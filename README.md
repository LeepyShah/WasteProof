# 🌿 WasteProof

> **Every kilo logged. Every pickup proven.**
> A mobile-friendly web app that helps societies, hostels, hotels and complexes keep a simple record of their separated waste — and hands useful waste to the right taker: scrap dealers, compost users and reuse NGOs.

Built for the **Tutedude Buildathon** (#TutedudeBuildathon #BuildForMyCity).
Full technical documentation (architecture, ER diagram, every module, advantages, limits, future scope): **[`docs/WasteProof_Technical_Documentation.pdf`](docs/WasteProof_Technical_Documentation.pdf)**.

> ⚠️ **Prototype.** Organisations, people and entries marked *Sample* are made-up demo data. Amounts and UPI payments are what users record, not verified by a bank. “Collected” does not mean recycled or composted, and WasteProof does not make a site legally compliant.

---

## The problem

Sites give waste away every day but often have **no simple record** of how much went out, who took it, when, or which pickup days were missed. Useful material (paper, metal, clothes, furniture, compost) gets mixed with garbage while the people who could use it never hear about it. From 1 April 2026, India's **Solid Waste Management Rules, 2026** make records matter even more for *bulk waste generators* (e.g. ≥ 100 kg of waste a day).

## What WasteProof does

| | Giver (site) | Taker (scrap dealer · compost user · reuse NGO) |
|---|---|---|
| **Record** | Date, type, weight (weighed / estimated / **“I don't know the weight”**), bags or bins, photo, expected price (default *Open to offers*) | — |
| **AI** | 📸 *Snap a photo — AI sorts it*: suggests type, weight, notes; blocks hazardous/sanitary waste; editable and re-runnable with a hint | — |
| **Match** | Listing becomes **Available**; matching takers get a notification | Sees **only the types they may take** (e-waste & batteries only if authorised), as a list or on a **map** with distances |
| **Book** | Sees offers; confirms **time & place** (taker comes / site drops off); **chat** per booking | **Select all** items of a site → one request; each item offered as **one total** or **₹ per kg** |
| **Prove** | Confirms pickup: who, when, weight (*Weighed* / *Estimated*), final ₹, **“Giver agreed to this weight and amount”** | Same; per-kg items: final ₹ = rate × actual weight, calculated by the server |
| **Pay** | Adds a **UPI ID**; sees Paid / To pay | Pays via **UPI QR / app link** or cash, records it |
| **Report** | Dashboard (total, collected, pending, **missed pickup days**, items awaiting weight), monthly report → print / PDF / CSV | **My purchases**: date-wise weights and ₹, by waste type, by month |

**Status flow:** `Logged → Available → Booked → Collected` (or `Missed`, which a site can restore with an audit stamp). A 🔔 bell shows notifications for requests, time changes, pickups, payments, messages and new matching listings.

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
| `npm run lint` · `npx tsc --noEmit` | ESLint 9 · type check |
| `npm run test:e2e -- http://localhost:3000/api [photo.jpg]` | **136 end-to-end checks** in 6 suites against a running server; `data/db.json` is backed up and restored. The photo enables live AI checks. |
| `npm run supabase:setup` | One-time Supabase upload + demo logins (see below) |

**Two ways to run:**

| | **Demo mode** (default) | **Supabase mode** |
|---|---|---|
| Turned on by | nothing — works out of the box | the three `SUPABASE` values in `.env.local` |
| Data | `data/db.json`, created with ~2 months of demo data on first run | Postgres tables in your Supabase project |
| Login | pick any sample organisation (no password) | **email + password**; each login belongs to one site or one taker, and every API call is checked |

### Supabase mode (real database + real login)

1. Create a free project at [supabase.com](https://supabase.com).
2. **SQL Editor** → paste and run [`supabase/schema.sql`](supabase/schema.sql) (tables + row-level security; safe to re-run).
3. **Project Settings → API**: put `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` (the service key stays on the server — never commit it).
4. `npm run supabase:setup` — uploads `data/db.json` and creates demo logins: `greenvalley@example.com`, `lotus@example.com`, `sunrise@example.com`, `cleanearth@example.com`, `mitti@example.com`, `seva@example.com` (password `WasteProof@2026`, or set `NEXT_PUBLIC_DEMO_PASSWORD`).
5. Restart `npm run dev`. The home page now shows **Sign in / Create account**, with a **Demo accounts** list underneath (one click signs in as each sample organisation — handy for judges). Organisations people register themselves are not listed.

### Demo walkthrough

1. Open `/` → **GreenValley Boys Hostel** (or sign in as `greenvalley@example.com`).
2. **Log waste** → *Snap a photo* → tick **“I don't know the weight”** → **Save** (price stays *Open to offers*).
3. Switch to **CleanEarth Scrap Aggregators** → **Available** (try **Map**) → tick the item → offer **₹10 per kg** → **Send request**.
4. Back as the hostel: 🔔 shows the request → **Listings → Booked** → **Set time & place**, **Chat** if needed.
5. **Confirm collection** → weigh **8 kg** → final amount shows **₹10/kg × 8 kg = ₹80** → tick *Giver agreed to this weight and amount* → pay by UPI or cash.
6. See it in **Dashboard**, **Report** (print/PDF/CSV) and the taker's **My purchases**.

---

## 🧱 Tech stack

| Part | Tool |
|---|---|
| Framework | **Next.js 16** (App Router) · React 18 · TypeScript 5 |
| UI | Tailwind CSS 3 · Radix UI primitives · lucide-react icons · sonner toasts |
| Charts · Maps · QR | Recharts · Leaflet with OpenStreetMap tiles · qrcode |
| AI | Google Gemini via `@google/generative-ai` (multi-model, hedged requests) |
| Data & login | JSON file store (demo) **or** Supabase Postgres + Auth (`@supabase/supabase-js`) behind the same API routes |

UI language: **English** (text goes through a small `t()` helper so a second language can be added later).

---

## 📁 Project structure

```
app/
  page.tsx                  Home: pick an organisation (demo) or sign in (Supabase)
  join/                     Register a new site or taker
  giver/                    log · listings · edit/[id] · dashboard · report · profile
  taker/                    market (list/map, Select all) · pickups · purchases · profile
  api/                      meta · me · sites · takers · waste (+ /[id]/status|schedule|collect|
                            payment|cancel-booking) · bookings · stats · purchases ·
                            notifications · chat · classify
components/                 WasteForm, AiScanner, RequestDialog, Handover, Dialogs (collect),
                            Payment (UPI), ChatDialog, NotificationBell, Maps/MapView,
                            AuthPanel, ProfileForm, AppShell, PersonaContext, WasteCard, bits, ui/*
lib/
  types.ts constants.ts     Data model, categories, taker types, demo data
  weight.ts                 Known weight / “awaiting weight” helpers (unknown is never 0 kg)
  dates.ts utils.ts geo.ts  India-time dates, ₹/kg/time formatters, distances & directions
  api.ts hooks.ts i18n.tsx  Client fetch (adds login token), useFetch, t() text helper
  supabase-browser.ts       Browser login client (anon key only)
  server/                   db (store + migrations), sbstore (Supabase tables), auth, entry,
                            registry, schedule, price, notify, stats, seed, http, waste
supabase/schema.sql         Tables, indexes, row-level security
scripts/supabase-setup.mjs  Upload data + create demo logins
tests/e2e/                  6 suites + run.mjs
data/db.json                Runtime data in demo mode (auto-created, git-ignored)
_legacy/                    Earlier prototype pages, kept for reference (not built)
```

---

## 🗂️ Data model

```mermaid
erDiagram
  SITE ||--o{ WASTE_ENTRY : "logs"
  TAKER ||--o{ WASTE_ENTRY : "books / collects"
  BOOKING ||--|{ WASTE_ENTRY : "groups (booking_id)"
  PROFILE }o--|| SITE : "login of (giver)"
  PROFILE }o--|| TAKER : "login of (taker)"
  WASTE_ENTRY ||--o{ MESSAGE : "chat (thread)"
  SITE ||--o{ NOTIFICATION : "receives"
  TAKER ||--o{ NOTIFICATION : "receives"

  SITE {
    string id PK
    string org
    string type
    string area_address
    int[]  pickup_days "0=Sun..6=Sat"
    float  lat_lng "map, optional"
    string upi_id "for payments, optional"
  }
  TAKER {
    string id PK
    string org
    string taker_type "scrap|compost|reuse"
    string[] accepts
    bool   ewaste_authorised
    string registration_no "self-declared"
    bool   accepts_dropoff
    float  lat_lng
  }
  PROFILE {
    uuid   user_id PK "Supabase auth user"
    string role "giver|taker"
    string org_id FK
  }
  WASTE_ENTRY {
    string id PK
    string site_id FK
    date   date
    string category
    float  est_weight "null = unknown, checked at pickup"
    bool   is_estimated
    int    bag_count
    int    expected_min_max "price range"
    string status "logged|available|booked|collected|missed"
    string booked_by_id FK
    string booking_id
    string offer_mode "total|per_kg"
    int    offered_min_max
    float  offer_rate "per kg"
    string handover_mode "pickup|dropoff"
    string schedule_status "proposed|confirmed"
    datetime collected_at
    float  actual_weight
    bool   actual_is_estimated
    bool   giver_agreed
    int    amount "final price"
    string payment_status "unpaid|paid"
  }
  NOTIFICATION {
    string id PK
    string to_role_to_id
    string kind
    datetime read_at
  }
  MESSAGE {
    string id PK
    string thread "booking_id"
    string from_role
    string text
  }
```

The pickup record lives on the entry (each entry has at most one pickup); a *booking* is the set of entries sharing a `booking_id`. *My purchases* is derived from collected entries — no extra table.

---

## 🔌 API (JSON; errors are `{ "detail": "…" }` with a 4xx status)

| Method & path | Purpose |
|---|---|
| `GET /api/meta` · `GET /api/me` | Sites, takers, categories · who is signed in (Supabase mode) |
| `POST /api/sites` · `PATCH /api/sites/:id` | Register / edit a giver (pickup days, UPI ID, map location) |
| `POST /api/takers` · `PATCH /api/takers/:id` | Register / edit a taker (type limits accepted waste; drop-offs need an address) |
| `GET /api/waste` | List entries (`taker_id` → only allowed types) |
| `POST /api/waste` · `PATCH /api/waste/:id` | Add / edit an entry (unknown weight needs a real photo; edit only while Logged/Available) |
| `PATCH /api/waste/:id/status` | Logged ↔ Available, → Missed, Missed → Available (restore) |
| `POST /api/bookings` | Request several items from one site; per item `offer_mode: total` (range) or `per_kg` (rate) |
| `POST /api/waste/:id/schedule` | Set/change handover mode, date, time window |
| `POST /api/waste/:id/collect` | Record pickup; `giver_agreed` required; per-kg → weight required, amount = rate × weight |
| `POST /api/waste/:id/payment` · `…/cancel-booking` | Mark paid (UPI/cash) · back to Available |
| `GET /api/stats` · `GET /api/purchases` | Dashboard/report numbers (incl. `awaiting_weight`) · taker's purchases |
| `GET·POST /api/notifications` · `GET·POST /api/chat` | Bell (list, mark read) · booking chat |
| `POST /api/classify` | `{ imageBase64, mimeType, hint? }` → AI classification |

In Supabase mode every route checks the signed-in user's role and organisation (`lib/server/auth.ts`).

---

## 🛡️ Rules the server enforces

- **Wet waste** is handed over the same day; **ready compost** is a separate type.
- **Sanitary / hazardous** waste is blocked by the AI (manual override for mistakes).
- **E-waste & batteries** only for authorised takers (registration no. shown as *self-declared, not verified*).
- Takers see and book **only their own types**; one request = **one site**, **all-or-nothing**.
- **Unknown weight** needs a real photo; it is shown as *to be checked at pickup*, never 0 kg, and reports count it as *awaiting weight*.
- **Per-kg offers** need the actual weight at pickup; the final amount is **rate × weight**, calculated by the server. A pickup can't be recorded without **“Giver agreed to this weight and amount”**.
- A **missed day** = a scheduled pickup day that passed with no pickup (India time).
- Booked/collected entries can't be edited; a restored missed entry keeps a timestamp.
- Only the site or the booked taker can change a handover, read its chat or record its payment.

---

## ⚠️ Known limitations

- **Supabase mode was built but could not be tested against a live project here** (no project keys were available). Demo mode is fully tested; run `npm run test:e2e` after setting up Supabase. The e2e suites target demo mode (they don't sign in).
- **Demo mode has no login** — anyone can pick any organisation.
- **JSON file storage** (demo) works on one server only; use Supabase for hosting (e.g. Vercel).
- **Payments are recorded, not verified** — UPI happens in the payer's app; WasteProof stores what users enter.
- **Notifications are in-app** (plus optional desktop alerts); no SMS/WhatsApp/email yet. Chat polls every few seconds.
- AI suggestions can be wrong; the giver always confirms. Map tiles need internet.
- English only for now.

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
| Leaflet | Maps | BSD-2-Clause |
| OpenStreetMap tiles | Map background (attribution shown on the map) | ODbL data / OSM tile usage policy |
| qrcode | UPI QR codes, generated in the browser | MIT |
| @supabase/supabase-js · Supabase | Database + login (optional) | MIT · Supabase terms |
| @google/generative-ai · Gemini API | Photo classification | Apache-2.0 · Google API terms |
| Unsplash photos | Stock category photos (hot-linked) | Unsplash License |
| Cabinet Grotesk (Fontshare), Plus Jakarta Sans & JetBrains Mono (Google Fonts) | Typography | ITF FFL / OFL |
| Claude Code (Anthropic) | AI coding assistant used during development | — |

No outside datasets are used; all sample data is generated in `lib/server/seed.ts`.

---

## 📄 License

MIT — see the tools table above for third-party licences.

-----
Live : https://waste-proof-v1.vercel.app/
