import { impliedFlags } from "./treats";
import { A11Y_BOOT_SCRIPT } from "./a11y";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { KEY_VYSADBA, type GardenMode, type Planting } from "./garden";
import { sessionExpired } from "./session";
import { MED_PREFIX } from "./meds";

// Signed out: profile, "Co mám doma" list and theme live only in this browser (localStorage);
// keys are kept identical so existing visitors keep their data. Signed in: health profile
// checkboxes and medicines live in the user's own `profiles` row (RLS: owner only).
const KEY_PROFILE = "ll-profil";
/** Saved herbs live in the profile flags as "fav:<species key>" (no extra database column needed). */
export const FAV_PREFIX = "fav:";
const KEY_DOMA = "ll-doma";
/** Complaints saved to the profile ("t:<topic>", "n:<condition>") live in the same flags. */
export const POTIZ_PREFIXES = ["t:", "n:"] as const;
/** Chosen profile picture: "avatar:<preset>" or "avatar:own" (uploaded photo), also in the flags. */
export const AVATAR_PREFIX = "avatar:";
/** Explicit consent to processing health data with the account: flag "souhlas:<YYYY-MM-DD>". */
export const CONSENT_PREFIX = "souhlas:";
const keepFlag = (f: string) => f.startsWith(AVATAR_PREFIX) || f.startsWith(CONSENT_PREFIX);
/** "Chci koupit" list lives in the flags as "buy:<species key>". */
export const BUY_PREFIX = "buy:";
export type Vysadba = Record<string, Planting>;
const KEY_THEME = "ll-theme";
/** Medicines of a signed-out user (moved to the account on sign-in). */
const KEY_MEDS = "ll-leky";
const KEY_MEDS_OTHER = "ll-leky-jine";

function read<T>(k: string, d: T): T {
  try {
    const v = localStorage.getItem(k);
    return v == null ? d : (JSON.parse(v) as T);
  } catch {
    return d;
  }
}
function write(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
}

export type Theme = "light" | "dark";
export type UIState = {
  // Poradce
  q: string;
  picked: string[];
  nem: string[];
  sub: string | null;
  pf: string;
  less: boolean;
  showPf: boolean;
  allT: boolean;
  // Co mám doma
  ds: string;
  // Atlas
  af: string;
  as: string;
  // Babské rady
  bf: string;
  bs: string;
  bv: string;
  // Zahrádka
  gt: string[];
  gm: GardenMode;
  gs: number;
  gl: string;
};
const INITIAL: UIState = {
  q: "",
  picked: [],
  nem: [],
  sub: null,
  pf: "vse",
  less: false,
  showPf: false,
  allT: false,
  ds: "",
  af: "vse",
  as: "",
  bf: "vse",
  bs: "",
  bv: "vse",
  gt: [],
  gm: "zahrada",
  gs: 4,
  gl: "S",
};

export type Account = { id: string; email: string; name: string };

type Ctx = {
  /** null = signed out; undefined = still checking the session */
  account: Account | null | undefined;
  /** Chosen medicine keys (signed in only) */
  meds: string[];
  setMeds: (m: string[]) => void;
  medsOther: string;
  saveMedsOther: (t: string) => void;
  saveName: (n: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  syncError: boolean;
  ui: UIState;
  setUI: (patch: Partial<UIState> | ((s: UIState) => Partial<UIState>)) => void;
  prof: ReadonlySet<string>;
  toggleProf: (k: string, on: boolean) => void;
  /** Favourite herbs (♡), stored in the profile flags as "fav:<key>" – works signed out too. */
  favs: string[];
  toggleFav: (k: string) => void;
  /** "Chci koupit" list, flags "buy:<key>". */
  buys: string[];
  toggleBuy: (k: string) => void;
  doma: string[];
  toggleDoma: (k: string) => void;
  /** Herbs the user grows or plans to grow (Zahrádka) – shared by every "Chci pěstovat" button. */
  vys: Vysadba;
  setVys: (f: (p: Vysadba) => Vysadba) => void;
  /** Chosen profile picture key ("" = none). */
  avatar: string;
  setAvatar: (a: string) => void;
  resetData: () => Promise<boolean>;
  /** Date of the health-data consent ("" = not given). */
  consent: string;
  giveConsent: () => void;
  /** Withdraws the consent and deletes the health data from the account and this device. */
  withdrawConsent: () => Promise<boolean>;
  /** Deletes the profile data (account row, this device) and signs out. */
  deleteAccount: () => Promise<boolean>;
  theme: Theme;
  setTheme: (t: Theme) => void;
};
const AppCtx = createContext<Ctx | null>(null);

export function applyTheme(t: Theme) {
  document.documentElement.classList.toggle("dark", t == "dark");
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute("content", t == "dark" ? "#101812" : "#eef5ee");
}

type ProfileRow = { display_name: string; flags: string[]; meds: string[]; meds_other: string };

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [ui, setUIState] = useState<UIState>(INITIAL);
  const [flags, setFlags] = useState<ReadonlySet<string>>(() => new Set());
  const [meds, setMedsState] = useState<string[]>([]);
  const [medsOther, setMedsOther] = useState("");
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [syncError, setSyncError] = useState(false);
  const [doma, setDoma] = useState<string[]>([]);
  const [vys, setVysState] = useState<Vysadba>({});
  const [theme, setThemeState] = useState<Theme>("light");
  const uid = useRef<string | null>(null);

  // Read browser-only data after hydration so server and client render the same first frame.
  useEffect(() => {
    setFlags(new Set(read<string[]>(KEY_PROFILE, [])));
    setMedsState(read<string[]>(KEY_MEDS, []));
    setMedsOther(read<string>(KEY_MEDS_OTHER, ""));
    setDoma(read<string[]>(KEY_DOMA, []));
    setVysState(read<Vysadba>(KEY_VYSADBA, {}));
    setThemeState(read<Theme>(KEY_THEME, "light"));
  }, []);

  // Session: load the signed-in user's profile row; fall back to the browser profile when signed out.
  useEffect(() => {
    let alive = true;
    async function load(user: User | null) {
      if (!user) {
        uid.current = null;
        setAccount(null);
        setMedsState(read<string[]>(KEY_MEDS, []));
        setMedsOther(read<string>(KEY_MEDS_OTHER, ""));
        setFlags(new Set(read<string[]>(KEY_PROFILE, [])));
        return;
      }
      if (uid.current == user.id) return;
      uid.current = user.id;
      const metaName = String(user.user_metadata?.["display_name"] ?? "");
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, flags, meds, meds_other")
        .eq("id", user.id)
        .maybeSingle();
      if (!alive || uid.current != user.id) return;
      let row: ProfileRow | null = data;
      if (error) setSyncError(true);
      // First sign-in on this device: carry over the checkboxes filled in before signing in.
      const local = read<string[]>(KEY_PROFILE, []);
      if (!error && (!row || (!row.flags.length && local.length))) {
        const next = {
          id: user.id,
          display_name: row?.display_name || metaName,
          flags: local,
          meds: row?.meds ?? [],
          meds_other: row?.meds_other ?? "",
        };
        const r = await supabase
          .from("profiles")
          .upsert(next)
          .select("display_name, flags, meds, meds_other")
          .single();
        if (!alive) return;
        row = r.data ?? next;
      }
      setAccount({ id: user.id, email: user.email ?? "", name: row?.display_name || metaName });
      const fl = new Set(row?.flags ?? []);
      // consent ticked at sign-up travels in the user metadata until the first sign-in
      const metaCons = String(user.user_metadata?.["souhlas_zdravi"] ?? "");
      if (metaCons && ![...fl].some((f) => f.startsWith(CONSENT_PREFIX))) {
        fl.add(CONSENT_PREFIX + metaCons);
        void supabase
          .from("profiles")
          .update({ flags: [...fl] })
          .eq("id", user.id);
      }
      // profile picture chosen at sign-up travels in the user metadata until the first sign-in
      const metaAv = String(user.user_metadata?.["avatar"] ?? "");
      if (metaAv && ![...fl].some((f) => f.startsWith(AVATAR_PREFIX))) {
        fl.add(AVATAR_PREFIX + metaAv);
        void supabase
          .from("profiles")
          .update({ flags: [...fl] })
          .eq("id", user.id);
      }
      setFlags(fl);
      // medicines entered before signing in move to the account
      let meds = row?.meds ?? [];
      let other = row?.meds_other ?? "";
      const lm = read<string[]>(KEY_MEDS, []);
      const lo = read<string>(KEY_MEDS_OTHER, "");
      if ((lm.length && !meds.length) || (lo && !other)) {
        meds = meds.length ? meds : lm;
        other = other || lo;
        void supabase.from("profiles").update({ meds, meds_other: other }).eq("id", user.id);
        write(KEY_MEDS, []);
        write(KEY_MEDS_OTHER, "");
      }
      setMedsState(meds);
      setMedsOther(other);
    }
    // "Zůstat přihlášen" was unticked and the app has been closed since: end the session.
    if (sessionExpired()) void supabase.auth.signOut({ scope: "local" });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event == "TOKEN_REFRESHED") return;
      // Defer: Supabase calls made inside this callback can deadlock the auth client.
      setTimeout(() => void load(session?.user ?? null), 0);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const saveRow = useCallback(async (patch: Partial<ProfileRow>) => {
    const id = uid.current;
    if (!id) return true;
    const { error } = await supabase.from("profiles").update(patch).eq("id", id);
    setSyncError(!!error);
    return !error;
  }, []);

  /** "Vymazat moje data": everything the user entered except account, name, picture and theme. */
  const resetData = useCallback(async () => {
    const keep = [...flags].filter(keepFlag);
    setFlags(new Set(keep));
    setMedsState([]);
    setMedsOther("");
    setDoma([]);
    setVysState({});
    setUIState(INITIAL);
    for (const k of [
      KEY_DOMA,
      KEY_VYSADBA,
      KEY_MEDS,
      KEY_MEDS_OTHER,
      "ll-zahrada-upravy",
      "ll-notif",
    ])
      try {
        localStorage.removeItem(k);
      } catch {
        /* storage unavailable */
      }
    write(KEY_PROFILE, keep);
    if (uid.current) return saveRow({ flags: keep, meds: [], meds_other: "" });
    return true;
  }, [flags, saveRow]);
  const consent = useMemo(
    () => ([...flags].find((f) => f.startsWith(CONSENT_PREFIX)) ?? "").slice(CONSENT_PREFIX.length),
    [flags],
  );
  const giveConsent = useCallback(() => {
    const d = new Date().toISOString().slice(0, 10);
    setFlags((p) => {
      const n = new Set([...p].filter((f) => !f.startsWith(CONSENT_PREFIX)));
      n.add(CONSENT_PREFIX + d);
      if (uid.current) void saveRow({ flags: [...n] });
      else write(KEY_PROFILE, [...n]);
      return n;
    });
  }, [saveRow]);
  const withdrawConsent = useCallback(async () => {
    const keep = [...flags].filter((f) => f.startsWith(AVATAR_PREFIX));
    const ok = await resetData();
    setFlags(new Set(keep));
    write(KEY_PROFILE, keep);
    if (uid.current) return (await saveRow({ flags: keep, meds: [], meds_other: "" })) && ok;
    return ok;
  }, [flags, resetData, saveRow]);
  const deleteAccount = useCallback(async () => {
    const id = uid.current;
    await resetData();
    setFlags(new Set());
    write(KEY_PROFILE, []);
    let ok = true;
    if (id) {
      // the row may not be deletable from the app: then at least empty every field
      const del = await supabase.from("profiles").delete().eq("id", id);
      if (del.error)
        ok = !(
          await supabase
            .from("profiles")
            .update({ display_name: "", flags: [], meds: [], meds_other: "" })
            .eq("id", id)
        ).error;
      await supabase.auth.updateUser({
        data: { display_name: "", avatar: "", souhlas_zdravi: "" },
      });
      await supabase.auth.signOut();
    }
    return ok;
  }, [resetData]);
  const setUI = useCallback<Ctx["setUI"]>((patch) => {
    setUIState((s) => ({ ...s, ...(typeof patch == "function" ? patch(s) : patch) }));
  }, []);
  const toggleProf = useCallback(
    (k: string, on: boolean) => {
      setFlags((p) => {
        const n = new Set(p);
        if (on) n.add(k);
        else n.delete(k);
        if (uid.current) void saveRow({ flags: [...n] });
        else write(KEY_PROFILE, [...n]);
        return n;
      });
    },
    [saveRow],
  );
  const setMeds = useCallback(
    (m: string[]) => {
      setMedsState(m);
      if (uid.current) void saveRow({ meds: m });
      else write(KEY_MEDS, m);
    },
    [saveRow],
  );
  const saveMedsOther = useCallback(
    (t: string) => {
      setMedsOther(t);
      if (!uid.current) write(KEY_MEDS_OTHER, t.slice(0, 1000));
      void saveRow({ meds_other: t.slice(0, 1000) });
    },
    [saveRow],
  );
  const saveName = useCallback(
    async (n: string) => {
      const name = n.trim().slice(0, 80);
      const ok = await saveRow({ display_name: name });
      if (ok) setAccount((a) => (a ? { ...a, name } : a));
      return ok;
    },
    [saveRow],
  );
  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);
  const toggleDoma = useCallback((k: string) => {
    setDoma((d) => {
      const n = d.includes(k) ? d.filter((x) => x != k) : [...d, k];
      write(KEY_DOMA, n);
      return n;
    });
  }, []);
  const setVys = useCallback((f: (p: Vysadba) => Vysadba) => {
    setVysState((p) => {
      const n = f(p);
      write(KEY_VYSADBA, n);
      return n;
    });
  }, []);
  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    write(KEY_THEME, t);
    applyTheme(t);
  }, []);

  const favs = useMemo(
    () => [...flags].filter((f) => f.startsWith(FAV_PREFIX)).map((f) => f.slice(FAV_PREFIX.length)),
    [flags],
  );
  /** "Chci koupit" list: profile flags "buy:<species key>". */
  const buys = useMemo(
    () => [...flags].filter((f) => f.startsWith(BUY_PREFIX)).map((f) => f.slice(BUY_PREFIX.length)),
    [flags],
  );
  const avatar = useMemo(
    () => [...flags].find((f) => f.startsWith(AVATAR_PREFIX))?.slice(AVATAR_PREFIX.length) ?? "",
    [flags],
  );
  const setAvatar = useCallback(
    (a: string) => {
      setFlags((p) => {
        const n = new Set([...p].filter((f) => !f.startsWith(AVATAR_PREFIX)));
        if (a) n.add(AVATAR_PREFIX + a);
        if (uid.current) void saveRow({ flags: [...n] });
        else write(KEY_PROFILE, [...n]);
        return n;
      });
    },
    [saveRow],
  );
  const toggleFav = useCallback(
    (k: string) => toggleProf(FAV_PREFIX + k, !flags.has(FAV_PREFIX + k)),
    [flags, toggleProf],
  );
  const toggleBuy = useCallback(
    (k: string) => toggleProf(BUY_PREFIX + k, !flags.has(BUY_PREFIX + k)),
    [flags, toggleProf],
  );

  // Everything that checks warnings reads one set: profile checkboxes plus "med:<key>" entries.
  // Medicines typed by name imply their condition too (a blood thinner → "krev").
  const prof = useMemo<ReadonlySet<string>>(() => {
    const own = medsOther.split("\n").filter(Boolean);
    const implied = impliedFlags(own).filter((f) => !flags.has(f));
    return meds.length || implied.length
      ? new Set([...flags, ...implied, ...meds.map((m) => MED_PREFIX + m)])
      : flags;
  }, [flags, meds, medsOther]);

  const value = useMemo(
    () => ({
      account,
      meds,
      setMeds,
      medsOther,
      saveMedsOther,
      saveName,
      signOut,
      syncError,
      ui,
      setUI,
      prof,
      toggleProf,
      favs,
      toggleFav,
      buys,
      toggleBuy,
      doma,
      toggleDoma,
      vys,
      setVys,
      avatar,
      setAvatar,
      resetData,
      consent,
      giveConsent,
      withdrawConsent,
      deleteAccount,
      theme,
      setTheme,
    }),
    [
      account,
      meds,
      setMeds,
      medsOther,
      saveMedsOther,
      saveName,
      signOut,
      syncError,
      ui,
      setUI,
      prof,
      toggleProf,
      favs,
      toggleFav,
      buys,
      toggleBuy,
      doma,
      toggleDoma,
      vys,
      setVys,
      avatar,
      setAvatar,
      resetData,
      consent,
      giveConsent,
      withdrawConsent,
      deleteAccount,
      theme,
      setTheme,
    ],
  );
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp must be used inside AppStateProvider");
  return c;
}

/** Inline script for <head>: applies the saved theme before first paint. */
export const THEME_BOOT_SCRIPT =
  `try{if(JSON.parse(localStorage.getItem("${KEY_THEME}"))==="dark"){document.documentElement.classList.add("dark")}}catch(e){}` +
  A11Y_BOOT_SCRIPT;
