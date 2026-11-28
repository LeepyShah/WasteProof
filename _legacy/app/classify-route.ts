import { NextRequest, NextResponse } from "next/server";

// ── Mock results (used when GEMINI_API_KEY is not set) ────────
const MOCK_RESULTS = [
  {
    type: "recyclable",
    item: "Plastic Bottle (PET #1)",
    confidence: 94,
    instructions: [
      "Rinse the bottle with water to remove any food or liquid residue",
      "Remove the bottle cap and label if possible to improve recyclability",
      "Crush the bottle flat to save space in collection bins",
      "Place in the blue recycling bin or take to a recycling center",
    ],
    points: 15,
    impact: "Saves 0.5kg of CO₂ emissions",
  },
  {
    type: "organic",
    item: "Food Waste / Compostable Material",
    confidence: 89,
    instructions: [
      "Collect in a dedicated food waste bin or compost container with a lid",
      "Mix with dry materials like paper scraps, dry leaves, or cardboard",
      "Keep the compost moist but not waterlogged — a good balance speeds decomposition",
      "Place in the green organic waste bin on your collection day",
    ],
    points: 10,
    impact: "Creates natural fertilizer, reduces methane emissions",
  },
  {
    type: "hazardous",
    item: "Battery / Chemical Container",
    confidence: 97,
    instructions: [
      "Do NOT throw in regular household trash — this is illegal in most regions",
      "Store safely in a sealed, non-reactive container away from children",
      "Locate your nearest hazardous waste collection point or e-waste center",
      "Many electronics retailers and pharmacies offer free battery recycling",
    ],
    points: 25,
    impact: "Prevents heavy metal contamination of soil and groundwater",
  },
  {
    type: "general",
    item: "Mixed / Non-Recyclable Waste",
    confidence: 82,
    instructions: [
      "Bag the waste securely in a black bin liner to prevent spillage",
      "Ensure the bag is tightly tied before placing in the general waste bin",
      "Check if any components can be separated for recycling first",
      "Place the bag in the general waste bin on your collection day",
    ],
    points: 5,
    impact: "Proper disposal prevents littering and pest infestations",
  },
  {
    type: "ewaste",
    item: "Electronic Device / E-Waste",
    confidence: 91,
    instructions: [
      "Do NOT dispose in regular trash — illegal in most countries",
      "Back up your data and perform a factory reset to protect your privacy",
      "Find an authorized e-waste recycling or refurbishment center near you",
      "Many manufacturers and retailers offer take-back programs for old devices",
    ],
    points: 30,
    impact: "Recovers valuable metals, prevents toxic leaching into environment",
  },
  {
    type: "recyclable",
    item: "Cardboard / Paper",
    confidence: 96,
    instructions: [
      "Remove any plastic wrapping, tape, or staples if possible",
      "Flatten cardboard boxes to save space in recycling bins",
      "Keep paper dry — wet paper degrades fiber quality significantly",
      "Bundle newspaper and magazines together with string or paper band",
    ],
    points: 12,
    impact: "Recycling 1 ton of paper saves 17 trees and 7,000 gallons of water",
  },
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { imageBase64, mimeType } = body;

    // ── Try real Gemini API if key is configured ──────────────
    if (process.env.GEMINI_API_KEY && imageBase64) {
      try {
        const { GoogleGenerativeAI } = await import("@google/generative-ai");
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        // gemini-2.5-flash is retired for new keys. Try models in order so a
        // temporary 503 "high demand" on one model falls back to the next.
        const MODELS = (process.env.GEMINI_MODEL || "gemini-3.8-flash,gemini-3.5-flash,gemini-3.1-flash-lite")
          .split(",")
          .map((m) => m.trim())
          .filter(Boolean);

        const prompt = `You are an expert waste classification AI for the WasteProof app.

Analyze the image and identify the waste item shown. Respond with ONLY a valid JSON object (no markdown code blocks, no explanation, just raw JSON):

{
  "type": "recyclable" | "organic" | "hazardous" | "general" | "ewaste",
  "item": "specific descriptive name of the waste item (e.g., 'PET Plastic Bottle', 'Alkaline Battery', 'Old Laptop')",
  "confidence": number between 65 and 99,
  "instructions": [
    "clear disposal instruction 1",
    "clear disposal instruction 2",
    "clear disposal instruction 3",
    "clear disposal instruction 4"
  ],
  "points": number between 5 and 30 (higher for harder-to-dispose items),
  "impact": "one-line environmental impact of proper disposal"
}

Classify as:
- recyclable: paper, cardboard, clean plastic, glass, metals, cans
- organic: food waste, plant matter, compostable packaging
- hazardous: batteries, chemicals, paint, medical waste, fluorescent bulbs
- ewaste: electronics, cables, phones, computers, appliances
- general: non-recyclable mixed waste, styrofoam, dirty packaging`;

        for (const modelName of MODELS) {
          try {
            const model = genAI.getGenerativeModel({
              model: modelName,
              generationConfig: { responseMimeType: "application/json" },
            });
            const result = await model.generateContent([
              prompt,
              {
                inlineData: {
                  data: imageBase64,
                  mimeType: mimeType || "image/jpeg",
                },
              },
            ]);

            const text = result.response.text().trim();
            // Extract JSON from response (handle potential markdown wrapping)
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              const aiResult = JSON.parse(jsonMatch[0]);
              // Validate required fields
              if (aiResult.type && aiResult.item && aiResult.instructions) {
                return NextResponse.json({
                  success: true,
                  result: aiResult,
                  demo: false,
                  model: modelName,
                });
              }
            }
            console.error(`Gemini (${modelName}) returned unparseable output:`, text);
          } catch (modelError) {
            console.error(`Gemini (${modelName}) failed:`, (modelError as Error).message);
          }
        }
      } catch (aiError) {
        console.error("Gemini API error:", aiError);
        // Fall through to mock response
      }
    }

    // ── Fallback: Return intelligent mock response ────────────
    // Add slight delay to simulate real API call
    await new Promise((resolve) => setTimeout(resolve, 800 + Math.random() * 600));

    const mockResult = MOCK_RESULTS[Math.floor(Math.random() * MOCK_RESULTS.length)];
    return NextResponse.json({
      success: true,
      result: mockResult,
      demo: true,
    });
  } catch (error) {
    console.error("Classify route error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Classification failed. Please try again.",
      },
      { status: 500 }
    );
  }
}
