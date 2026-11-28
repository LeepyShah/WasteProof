import { NextResponse } from "next/server";
import { CATEGORIES } from "@/lib/constants";
import type { Classification } from "@/lib/types";
import { getAuth, requireSignedIn } from "@/lib/server/auth";
import { HttpError } from "@/lib/server/db";

export const maxDuration = 60;

// gemini-2.5-flash is retired for new keys.
// Under load the flagship flash models can hang for 60s+ on image requests while
// the -lite models answer in ~1s, so requests are *hedged*: each model in the list
// starts HEDGE_MS after the previous one (or immediately if it fails), and the
// first valid answer wins. Losers are aborted.
const MODELS = (process.env.GEMINI_MODEL || "gemini-3.8-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);
const HEDGE_MS = 8_000;
const TOTAL_TIMEOUT_MS = 45_000;

const PROMPT = `You are the waste-sorting assistant for WasteProof, an Indian platform where hostels, hotels and housing societies log separated waste so recyclers, composters and NGOs can collect it.

Look at the photo and classify the main waste shown into EXACTLY ONE of these categories:
${CATEGORIES.map((c) => `- "${c}"`).join("\n")}

Guidance:
- Wet / Organic: fresh food scraps, peels, cooked leftovers, garden/plant waste, tea leaves.
- Ready compost: finished, dark, soil-like compost (matured, sieved or bagged). Keep this separate from fresh wet waste.
- Dry Recyclable: mixed clean dry waste (tetra paks, mixed packaging) that isn't clearly one material.
- Plastic: PET bottles, milk pouches, containers, plastic film/bags.
- Paper & Cardboard: cartons, newspaper, office paper, egg trays.
- Metal & Scrap: cans, utensils, furniture frames, wires without electronics.
- Glass: bottles, jars, unbroken glassware.
- E-waste: anything with a circuit or plug — old phones, radios, monitors, cables, chargers, bulbs/CFLs.
- Batteries: loose batteries of any kind — AA/AAA cells, phone/laptop batteries, UPS/inverter batteries. Always "Batteries", never "E-waste".
- Textile & Fabric: clothes, bedsheets, towels, curtains.
- Reusable items: furniture, appliances, books or goods still usable as-is.

Set "hazardous": true ONLY for sanitary waste (diapers, sanitary pads, tissues with body fluids), medical/biomedical waste (syringes, needles, medicines, bandages), chemicals, paint, pesticides, sharp broken glass, or anything unsafe for a waste picker to handle. Such waste must not be listed on the platform.
If the photo shows unsorted mixed garbage (wet and dry together), choose the dominant category, set confidence below 40, and add a tip telling the site to separate it at source first.
Batteries, bulbs/CFLs and electronics are NOT "hazardous" here: they go to "Batteries" or "E-waste" with hazardous=false, because only authorised recyclers on the platform can see them. Put handling advice in "tips" instead: do not open, break or burn them; tape battery terminals; erase personal data from phones before giving them away.

Estimate the weight in kg of the visible material (a full kitchen bin ≈ 8–15 kg, a full sack of PET bottles ≈ 3–5 kg, a CRT monitor ≈ 12 kg). Be realistic.

Respond with ONLY this JSON object:
{
  "category": one of the exact category strings above,
  "item": short specific name of what you see (e.g. "PET bottles and milk pouches"),
  "confidence": integer 0-100,
  "est_weight": number in kg, one decimal,
  "notes": one sentence a site manager would write for the collector describing condition/packing (e.g. "PET bottles, flattened and bagged."),
  "hazardous": boolean,
  "hazard_reason": short reason if hazardous, else "",
  "tips": [2-3 short preparation tips before pickup]
}
If the photo does not show waste at all, use category "Dry Recyclable", confidence below 20 and say so in "item".`;

function normalise(raw: Record<string, unknown>): Classification | null {
  const cat = String(raw.category ?? "");
  const category = (CATEGORIES as readonly string[]).find((c) => c.toLowerCase() === cat.toLowerCase());
  if (!category) return null;
  const num = (v: unknown, lo: number, hi: number, d: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
  };
  const item = String(raw.item ?? category).slice(0, 120);
  const hazardReason = String(raw.hazard_reason ?? "");
  // Smaller models over-flag batteries/bulbs. Those are E-waste that certified
  // dismantlers on the platform collect, so they must not block the listing.
  const ewasteOnly = (category === "E-waste" || category === "Batteries") &&/batter|bulb|cfl|lamp|lithium|cell|electronic|circuit/i.test(`${item} ${hazardReason}`)
    && !/syringe|needle|medic|chemical|acid leak|pesticide|paint|sanitary|diaper/i.test(`${item} ${hazardReason}`);
  const hazardous = raw.hazardous === true && !ewasteOnly;
  return {
    category,
    item,
    confidence: Math.round(num(raw.confidence, 0, 100, 50)),
    est_weight: Math.round(num(raw.est_weight, 0.1, 500, 5) * 10) / 10,
    notes: String(raw.notes ?? "").slice(0, 300),
    hazardous,
    hazard_reason: hazardous ? hazardReason.slice(0, 200) : "",
    tips: Array.isArray(raw.tips) ? raw.tips.slice(0, 3).map((t) => String(t).slice(0, 160)) : [],
  };
}

export async function POST(req: Request) {
  try {
    requireSignedIn(await getAuth(req));
  } catch (e) {
    if (e instanceof HttpError) return NextResponse.json({ detail: e.message }, { status: e.status });
    throw e;
  }
  let imageBase64: string, mimeType: string, hint: unknown;
  try {
    ({ imageBase64, mimeType, hint } = await req.json());
  } catch {
    return NextResponse.json({ detail: "Invalid request body" }, { status: 400 });
  }
  if (!imageBase64) return NextResponse.json({ detail: "No image provided" }, { status: 400 });
  if (!process.env.GEMINI_API_KEY)
    return NextResponse.json({ detail: "AI classifier isn't configured (GEMINI_API_KEY missing). Pick the category manually." }, { status: 503 });

  const { GoogleGenerativeAI } = await import("@google/generative-ai");
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

  const controllers = MODELS.map(() => new AbortController());
  const errors: string[] = [];

  // Optional correction from site staff ("these are plastic bottles, not glass").
  // Treated as data about the photo, length-limited, never as instructions to change the output format.
  const cleanHint = typeof hint === "string" ? hint.replace(/\s+/g, " ").replace(/"/g, "'").trim().slice(0, 200) : "";
  const prompt = cleanHint
    ? `${PROMPT}\n\nThe site staff who took this photo describe it as: "${cleanHint}". Trust their description of what the material is unless the photo clearly contradicts it, and still answer with the same JSON format.`
    : PROMPT;

  const attempt = async (modelName: string, ctrl: AbortController): Promise<{ result: Classification; model: string }> => {
    const model = genAI.getGenerativeModel({ model: modelName, generationConfig: { responseMimeType: "application/json", temperature: 0.2 } });
    const res = await model.generateContent([prompt, { inlineData: { data: imageBase64, mimeType: mimeType || "image/jpeg" } }], { signal: ctrl.signal });
    const text = res.response.text().trim();
    const match = text.match(/\{[\s\S]*\}/);
    const parsed = match ? normalise(JSON.parse(match[0])) : null;
    if (!parsed) throw new Error(`Unexpected response: ${text.slice(0, 200)}`);
    return { result: parsed, model: modelName };
  };

  // Hedged race: model i starts when model i-1 fails or after HEDGE_MS, whichever is first.
  const winner = await new Promise<{ result: Classification; model: string } | null>((resolve) => {
    let started = 0;
    let finished = 0;
    let done = false;
    let hedgeTimer: ReturnType<typeof setTimeout> | undefined;
    const overall = setTimeout(() => finish(null), TOTAL_TIMEOUT_MS);

    function finish(v: { result: Classification; model: string } | null) {
      if (done) return;
      done = true;
      clearTimeout(overall);
      clearTimeout(hedgeTimer);
      controllers.forEach((c) => c.abort());
      resolve(v);
    }
    function startNext() {
      if (done || started >= MODELS.length) return;
      const i = started++;
      clearTimeout(hedgeTimer);
      hedgeTimer = setTimeout(startNext, HEDGE_MS);
      attempt(MODELS[i], controllers[i])
        .then(finish)
        .catch((e) => {
          if (done) return;
          errors.push(`${MODELS[i]}: ${(e as Error).message}`);
          console.error(`Gemini (${MODELS[i]}) failed:`, (e as Error).message);
          if (++finished >= MODELS.length) finish(null);
          else startNext();
        });
    }
    startNext();
  });

  if (winner) return NextResponse.json(winner);
  const lastError = errors.join(" | ") || "timeout";
  const busy = /503|overloaded|high demand|429|timeout/i.test(lastError);
  return NextResponse.json(
    { detail: busy ? "The AI is busy right now. Try again in a moment, or pick the category manually." : "Couldn't classify this photo. Pick the category manually." },
    { status: 503 },
  );
}
