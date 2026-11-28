// Runs every end-to-end suite against a running WasteProof server, then puts
// data/db.json back exactly as it was (the suites create test entries).
//
//   npm run build && npm start          # or npm run dev
//   node tests/e2e/run.mjs [http://localhost:3000/api] [path/to/photo.jpg]
//
// The optional photo enables the live Gemini checks in edit-and-ai.mjs
// (needs GEMINI_API_KEY on the server).
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));
const db = path.join(here, "..", "..", "data", "db.json");
const backup = `${db}.e2e-backup`;
const base = process.argv[2] || "http://localhost:3000/api";
const img = process.argv[3];

try {
  await fetch(`${base}/meta`);
} catch {
  console.error(`No server at ${base}. Start one with "npm run dev" first.`);
  process.exit(1);
}

const hadDb = fs.existsSync(db);
if (hadDb) fs.copyFileSync(db, backup);
let failed = 0;
try {
  for (const suite of ["plan-rules.mjs", "registration-prices.mjs", "handover.mjs", "edit-and-ai.mjs", "comms-payments.mjs", "unknown-weight.mjs"]) {
    const args = [path.join(here, suite), base, ...(suite === "edit-and-ai.mjs" && img ? [img] : [])];
    let out;
    try {
      out = execFileSync(process.execPath, args, { encoding: "utf8" });
    } catch (e) {
      out = `${e.stdout ?? ""}${e.stderr ?? ""}`;
      failed++;
    }
    const fails = out.split("\n").filter((l) => l.startsWith("FAIL"));
    const summary = out.trim().split("\n").at(-1);
    console.log(`${fails.length ? "✗" : "✓"} ${suite.padEnd(26)} ${summary}`);
    fails.forEach((l) => console.log(`    ${l}`));
    failed += fails.length;
  }
} finally {
  // Copy back (not rename): on Windows a rename fails with EPERM while an editor
  // or the dev server has db.json open. Retry briefly, keep the backup on failure.
  let restored = !hadDb;
  for (let i = 0; i < 20 && !restored; i++) {
    try { fs.copyFileSync(backup, db); restored = true; } catch { await new Promise((r) => setTimeout(r, 150)); }
  }
  if (hadDb && restored) fs.rmSync(backup, { force: true });
  if (!hadDb) fs.rmSync(db, { force: true });
  console.log(restored ? "data/db.json restored." : `Could not restore data/db.json — your original is safe in ${backup}`);
}
process.exit(failed ? 1 : 0);
