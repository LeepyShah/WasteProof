"use client";

/**
 * The app is English-only. UI text goes through `t("…")`, which today just returns
 * the English text (filling `{name}` placeholders). This keeps the UI ready for a
 * second language later without touching every component again.
 *   const t = useT();  t("Log waste")  t("{n} items", { n: 3 })
 */
type Vars = Record<string, string | number>;
export type T = (text: string, vars?: Vars) => string;

const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`)) : s);
const t: T = (text, vars) => fill(text, vars);

export const useT = () => t;
