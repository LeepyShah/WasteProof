"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import { authEnabled, supabase } from "@/lib/supabase-browser";
import type { Meta, Persona, Role } from "@/lib/types";

interface Ctx {
  meta: Meta | null;
  persona: Persona | null;
  /** true once the stored choice AND the giver/taker list are loaded */
  ready: boolean;
  setPersona: (p: { id: string; role: Role } | null) => void;
  /** re-fetch givers/takers (after registering or editing a profile) */
  reloadMeta: () => Promise<Meta>;
  /** Supabase login mode (real accounts) vs demo picker */
  authMode: boolean;
  account: { checked: boolean; signedIn: boolean; email: string | null; choice: { id: string; role: Role } | null };
  refreshAccount: () => Promise<void>;
}

const PersonaCtx = createContext<Ctx | null>(null);
const KEY = "wp_persona";

/* ── Stored choice: only {id, role} — details always come fresh from the server ── */
type Choice = { id: string; role: Role } | null;
const listeners = new Set<() => void>();
let memory: Choice = null;
let cachedRaw: string | null | undefined;
let cachedVal: Choice = null;

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function getSnapshot(): Choice {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return memory;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      const p = JSON.parse(raw || "null");
      cachedVal = p && typeof p.id === "string" && (p.role === "giver" || p.role === "taker") ? { id: p.id, role: p.role } : null;
    } catch {
      cachedVal = null;
    }
  }
  return cachedVal;
}

// On the server (and during hydration) the choice is unknown → `undefined` = not ready.
const getServerSnapshot = () => undefined;

function storeChoice(p: Choice) {
  memory = p;
  try {
    if (p) localStorage.setItem(KEY, JSON.stringify({ id: p.id, role: p.role }));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable: memory fallback */
  }
  listeners.forEach((l) => l());
}

/** Supabase-login state: signed in? which organisation does this login belong to? */
type Account = { checked: boolean; signedIn: boolean; email: string | null; choice: Choice };

export function PersonaProvider({ children }: { children: React.ReactNode }) {
  const picked = useSyncExternalStore<Choice | undefined>(subscribe, getSnapshot, getServerSnapshot);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [account, setAccount] = useState<Account>({ checked: !authEnabled, signedIn: false, email: null, choice: null });

  // Supabase mode: the persona comes from the login (GET /api/me), not from a picker.
  const refreshAccount = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    if (!data.session) return setAccount({ checked: true, signedIn: false, email: null, choice: null });
    try {
      const me = await api.get<{ email: string | null; role: Role | null; org_id: string | null }>("/me");
      setAccount({ checked: true, signedIn: true, email: me.email, choice: me.role && me.org_id ? { id: me.org_id, role: me.role } : null });
    } catch {
      setAccount({ checked: true, signedIn: false, email: null, choice: null });
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const first = setTimeout(refreshAccount, 0);
    const { data } = supabase.auth.onAuthStateChange(() => { refreshAccount(); });
    return () => { clearTimeout(first); data.subscription.unsubscribe(); };
  }, [refreshAccount]);

  const choice: Choice | undefined = authEnabled ? (account.checked ? account.choice : undefined) : picked;
  const setPersona = useCallback((p: { id: string; role: Role } | null) => {
    if (authEnabled) {
      if (!p) supabase?.auth.signOut(); // "switch role" = sign out
      else refreshAccount();
      return;
    }
    storeChoice(p);
  }, [refreshAccount]);

  const reloadMeta = useCallback(async () => {
    const m = await api.get<Meta>("/meta");
    setMeta(m);
    return m;
  }, []);

  useEffect(() => {
    let live = true;
    api.get<Meta>("/meta").then((m) => live && setMeta(m)).catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const persona = useMemo<Persona | null>(() => {
    if (!choice || !meta) return null;
    if (choice.role === "giver") {
      const g = meta.givers.find((x) => x.id === choice.id);
      return g ? ({ ...g, role: "giver" } as Persona) : null;
    }
    const t = meta.takers.find((x) => x.id === choice.id);
    return t ? ({ ...t, role: "taker" } as Persona) : null;
  }, [choice, meta]);

  const value = useMemo<Ctx>(
    () => ({ meta, persona, ready: choice !== undefined && meta !== null, setPersona, reloadMeta, authMode: authEnabled, account, refreshAccount }),
    [meta, persona, choice, setPersona, reloadMeta, account, refreshAccount],
  );
  return <PersonaCtx.Provider value={value}>{children}</PersonaCtx.Provider>;
}

export const usePersona = () => {
  const c = useContext(PersonaCtx);
  if (!c) throw new Error("usePersona outside PersonaProvider");
  return c;
};

/** For pages under a role guard: persona and meta are guaranteed there. */
export const useActivePersona = () => usePersona().persona as Persona;
export const useMeta = () => usePersona().meta as Meta;
