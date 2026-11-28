# 🌿 WasteProof

> **Every kilo logged. Every pickup proven.**
> A mobile-friendly web app that helps societies, hostels, hotels and complexes keep a simple record of their separated waste — and hands useful waste to the right taker: scrap dealers, compost users and reuse NGOs.

Built for the **Tutedude Buildathon** (#TutedudeBuildathon #BuildForMyCity).
Full technical documentation (architecture, ER diagram, every module, advantages, limits, future scope): **[`docs/WasteProof_Technical_Documentation.pdf`](docs/WasteProof_Technical_Documentation.pdf)**.

> ⚠️ **Prototype.** All organisations, people and entries marked *Sample* are made-up demo data. Amounts are what users type, not proof of payment. “Collected” does not mean recycled or composted, and WasteProof does not make a site legally compliant.

---

## The problem

Sites give waste away every day but often have **no simple record** of how much went out, who took it, when, or which pickup days were missed. Useful material (paper, metal, clothes, furniture, compost) gets mixed with garbage while the people who could use it never hear about it. From 1 April 2026, India's **Solid Waste Management Rules, 2026** make records matter even more for *bulk waste generators* (e.g. ≥ 100 kg of waste a day).

## What WasteProof does

| | Giver (site) | Taker (scrap dealer · compost user · reuse NGO) |
|---|---|---|
| **Record** | Log date, waste type, weight (weighed or estimated, bags/bins), photo, expected price | — |
| **AI** | 📸 *Snap a photo — AI sorts it*: suggests type, weight, notes; blocks hazardous/sanitary waste; editable and re-runnable with a hint | — |
| **Match** | Listing becomes **Available** | Sees **only the types they're allowed to take** (e-waste & batteries only if authorised) |
| **Book** | Sees offers, sets **time & place** (taker comes / site drops off) | **Select all** items from one site → one request with an offer per item |
| **Prove** | Confirms pickup: who, when, real weight, final ₹ | Same, from their side |
| **Report** | Dashboard (total, collected, pending, **missed pickup days**), monthly report → print / PDF / CSV | **My purchases**: date-wise weights and ₹, by waste type, by month |

**Status flow:** `Logged → Available → Booked → Collected` (or `Missed`, which a site can restore with an audit stamp).

---

## ⚡ Quick start

Requirements: **Node.js 20+** (tested on Node 24).

```bash
npm install
cp .env.example .env.local      # then paste your Gemini key (optional)
npm run dev                     # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run lint` | ESLint 9 (Next.js + React hooks rules) |
| `npx tsc --noEmit` | Type check |
| `npm run test:e2e -- http://localhost:3000/api [photo.jpg]` | 88 end-to-end checks against a running server (4 suites in `tests/e2e/`); `data/db.json` is backed up and restored. The photo enables live AI checks. |

**No Gemini key?** Everything works except the photo classifier, which shows a friendly message and the giver picks the type by hand.

**Data:** stored in `data/db.json` (git-ignored). It is **created and filled with ~2 months of demo data automatically** on first run. Delete the file (even while the server runs) to start fresh. Older files are upgraded in place.

### Demo walkthrough (no sign-up needed)

1. Open `/` → pick **GreenValley Boys Hostel** under *I give waste*.
2. **Log waste** → *Snap a photo* → AI fills type, weight, notes → set price → **Save**.
3. Switch role (⎋ icon top-right) → pick **CleanEarth Scrap Aggregators** under *I take waste*.
4. **Available** → tick items or **Select all** for a site → adjust offers → **Send request**.
5. Switch back to the hostel → **Listings → Booked** → **Set time & place** → later **Confirm collection** (real weight + final ₹).
6. See it in **Dashboard**, **Report** (print/PDF/CSV) and the taker's **My purchases**.
7. Want your own site or taker? **“+ Add your site” / “+ Join as a taker”** on the home page.

---

## 🧱 Tech stack

| Part | Tool |
|---|---|
| Framework | **Next.js 16** (App Router) · React 18 · TypeScript 5 |
| UI | Tailwind CSS 3 · Radix UI primitives (dialog, switch, checkbox, label) · lucide-react icons · sonner toasts |
| Charts | Recharts |
| AI | Google Gemini via `@google/generative-ai` (multi-model, hedged requests) |
| Data | JSON file store (`data/db.json`) behind Next.js API routes |
| Fonts | Cabinet Grotesk (Fontshare), Plus Jakarta Sans & JetBrains Mono (Google Fonts) |

---

## 📁 Project structure

```
app/
  page.tsx                  Home: choose a giver/taker, or join
  join/                     Register a new site or taker
  giver/                    log · listings · edit/[id] · dashboard · report · profile
  taker/                    market (Select all) · pickups · purchases · profile
  api/
    meta/                   GET  sites, takers, categories, stock photos
    sites/, sites/[id]      POST register site · PATCH edit site
    takers/, takers/[id]    POST register taker · PATCH edit taker
    waste/                  GET  list/filter · POST add entry
    waste/[id]/             PATCH edit · status · schedule · collect · cancel-booking
    bookings/               POST multi-item request (all-or-nothing)
    stats/                  GET  monthly dashboard numbers (missed pickup days)
    purchases/              GET  taker's purchase history
    classify/               POST photo → AI waste type
components/                 AppShell, WasteForm, AiScanner, RequestDialog, Handover,
                            WasteCard, Dialogs, ProfileForm, PersonaContext, bits, ui/*
lib/
  types.ts constants.ts     Data model, categories, taker types, demo data
  dates.ts utils.ts         India-time dates, formatters (₹, kg, time windows)
  api.ts hooks.ts wp.ts     Client fetch wrapper, useFetch, category/status styles
  server/                   db (JSON store + migrations), seed, stats, registry,
                            entry, price, schedule, http, waste  ← all business rules
data/db.json                Runtime data (auto-created, git-ignored)
_legacy/                    Earlier prototype pages, kept for reference (not built)
```

---

## 🗂️ Data model

```mermaid
erDiagram
  SITE ||--o{ WASTE_ENTRY : "logs"
  TAKER ||--o{ WASTE_ENTRY : "books / collects"
  BOOKING ||--|{ WASTE_ENTRY : "groups (booking_id)"

  SITE {
    string id PK
    string org
    string type
    string area
    string address
    int[]  pickup_days "0=Sun..6=Sat"
    string name "contact person"
  }
  TAKER {
    string id PK
    string org
    string taker_type "scrap|compost|reuse"
    string[] accepts
    bool   ewaste_authorised
    string registration_no "self-declared"
    bool   accepts_dropoff
    string address
  }
  WASTE_ENTRY {
    string id PK
    string site_id FK
    date   date
    string category
    float  est_weight
    bool   is_estimated
    int    bag_count
    int    expected_min_max "price range"
    string status "logged|available|booked|collected|missed"
    string booked_by_id FK
    string booking_id
    int    offered_min_max
    string handover_mode "pickup|dropoff"
    date   pickup_date
    string pickup_time_window
    string schedule_status "proposed|confirmed"
    string collected_by
    datetime collected_at
    float  actual_weight
    bool   actual_is_estimated
    int    amount "final price"
    json   ai "item, confidence"
  }
```

The pickup record (collector, time, weight, amount) lives on the entry itself; a *booking* is the set of entries sharing a `booking_id`. *My purchases* is derived from collected entries — no extra table.

---

## 🔌 API (all JSON; errors are `{ "detail": "…" }` with a 4xx status)

| Method & path | Purpose |
|---|---|
| `GET /api/meta` | Sites, takers, categories, stock photos |
| `POST /api/sites` · `PATCH /api/sites/:id` | Register / edit a giver (pickup days required) |
| `POST /api/takers` · `PATCH /api/takers/:id` | Register / edit a taker (type limits accepted waste) |
| `GET /api/waste?site_id&status&category&taker_id&booked_by_id&id` | List entries (taker_id → only allowed types) |
| `POST /api/waste` · `PATCH /api/waste/:id` | Add / edit an entry (edit only while Logged/Available) |
| `PATCH /api/waste/:id/status` | Logged ↔ Available, → Missed, Missed → Available (restore) |
| `POST /api/bookings` | Book several items from one site with per-item offers |
| `POST /api/waste/:id/schedule` | Set/change handover mode, date, time window |
| `POST /api/waste/:id/collect` | Record pickup: who, when, weight, final ₹ |
| `POST /api/waste/:id/cancel-booking` | Back to Available |
| `GET /api/stats?site_id&month` | Dashboard & report numbers |
| `GET /api/purchases?taker_id&month` | Taker's purchase history |
| `POST /api/classify` | `{ imageBase64, mimeType, hint? }` → AI classification |

---

## 🛡️ Rules the server enforces

- **Wet waste** is handed over the same day; **ready compost** is a separate type.
- **Sanitary / hazardous** waste is blocked by the AI (with a manual override for mistakes).
- **E-waste & batteries** are visible and bookable only by takers marked as authorised (registration no. shown as *self-declared, not verified*).
- Each taker sees and books **only their own types**; one request = **one site**, **all-or-nothing**.
- Weights are labelled **estimated** unless weighed on a scale; bags/bins can be recorded.
- A **missed day** = a scheduled pickup day that passed with no pickup recorded (India time).
- Booked / collected entries can't be edited; restoring a missed entry leaves a timestamp.
- Only the site or the booked taker can change a handover; a site's change confirms it, a taker's change needs the site to confirm again.

---

## ⚠️ Known limitations

- **No real login** — anyone can pick any organisation (demo persona picker). Supabase auth + row-level security is the planned next step.
- **JSON file storage** — fine for one server; it won't persist on serverless hosts like Vercel. Move to Postgres/Supabase for production.
- AI suggestions can be wrong; the giver always confirms. Weights from photos are rough estimates.
- No notifications, maps, payments, chat or multi-language UI yet.

See the PDF for the full list of solved vs. remaining problems and future scope.

---

## 🧰 Tools, libraries & data

| Item | Use | Licence |
|---|---|---|
| Next.js, React | App framework | MIT |
| Tailwind CSS, tailwindcss-animate | Styling | MIT |
| Radix UI, class-variance-authority, clsx, tailwind-merge | UI primitives & class helpers | MIT |
| lucide-react | Icons | ISC |
| sonner | Toasts | MIT |
| Recharts | Charts | MIT |
| @google/generative-ai | Gemini API client | Apache-2.0 |
| Google Gemini API | Photo classification | Google API terms |
| Unsplash photos | Stock category photos (hot-linked) | Unsplash License |
| Fontshare (Cabinet Grotesk), Google Fonts | Typography | ITF FFL / OFL |
| Claude Code (Anthropic) | AI coding assistant used during development | — |

No outside datasets are used; all sample data is generated in `lib/server/seed.ts`.

---

## 📄 License

MIT — see the tools table above for third-party licences.
