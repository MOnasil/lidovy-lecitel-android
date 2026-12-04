// Static encyclopedia dataset (species, studies, conditions…). Imported as raw text and parsed
// once: TypeScript would otherwise infer a type for the whole 2 MB JSON file.
import raw from "@/data/ll-data.json?raw";
import type { Grade, LLData, Nem, Species, Study, Topic } from "./types";
import { MED, MED_PREFIX, medsHitting, medsIn, type Med } from "./meds";

export const D = JSON.parse(raw) as LLData;

export const norm = (s: string) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Czech number formatting with a non-breaking space as thousands separator (SSR-safe). */
export const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");

export const SP: Record<string, Species> = Object.fromEntries(D.species.map((s) => [s.k, s]));
export const TP: Record<string, Topic> = Object.fromEntries(D.topics.map((t) => [t.k, t]));
export const NM: Record<string, Nem> = Object.fromEntries(D.nem.map((n) => [n.k, n]));
export const TOP: Topic[] = D.order.map((k) => TP[k]!).filter(Boolean);

export const HUM = [
  "meta_analysis",
  "clinical_trial",
  "systematic_review",
  "observational",
  "human_other",
];
export const STL: Record<string, string> = {
  meta_analysis: "přehledová studie",
  clinical_trial: "studie s lidmi",
  systematic_review: "přehledová studie",
  observational: "sledování lidí",
  human_other: "studie s lidmi",
  case_report: "popsaný případ",
  review: "přehled výzkumu",
  animal: "pokus na zvířatech",
  in_vitro: "laboratorní pokus",
  ex_vivo: "laboratorní pokus",
};
export const GL: Record<Grade, string> = {
  S: "Doloženo mnoha studiemi",
  A: "Pozitivní účinky testovány na lidech",
  B: "První pozitivní testy na lidech",
  C: "Méně jisté",
};
export const KAT: Record<string, [string, string, string]> = {
  bylina: ["bylinu", "bylině", "Byliny z ČR"],
  houba: ["houbu", "houbě", "Houby"],
  exot: ["rostlinu", "rostlině", "Dovážené rostliny"],
  vcela: ["včelí produkt", "včelím produktu", "Včelí produkty"],
  potr: ["potravinu", "potravině", "Zelenina, semena a potraviny"],
};
export const kat = (s: Species) => KAT[s.kat] ?? KAT["exot"]!;

export const FLAGS: [string, string][] = [
  ["leky", "Pravidelně užívám léky (např. antikoncepci, antidepresiva, léky na srdce)"],
  ["krev", "Užívám léky na ředění krve nebo mám poruchu srážlivosti"],
  ["tlak", "Mám vysoký krevní tlak nebo nemocné srdce"],
  ["cukr", "Užívám léky na cukrovku"],
  ["operace", "Čeká mě operace"],
  ["ledviny", "Mám nemocné ledviny nebo ledvinové kameny"],
  ["jatra", "Mám nemocná játra"],
  ["imuno", "Mám autoimunitní nemoc, jsem po transplantaci nebo užívám léky tlumící imunitu"],
  ["onko", "Léčím se s rakovinou"],
  ["tehot", "Jsem těhotná"],
];

/** More conditions and allergies; a herb warning whose text matches `rx` is marked as unsuitable. */
export const CONDS: { k: string; n: string; kw: string; rx: RegExp }[] = [
  {
    k: "c:hvezd",
    n: "Alergie na heřmánek, ambrozii a příbuzné rostliny (pelyněk, třapatka, měsíček)",
    kw: "alergie pyl senna ambrozie pelynek hermanek hvezdnicovite slozkokvete trapatka mesicek",
    rx: /hvězdnic|ambroz|pelyň|kopretin/,
  },
  {
    k: "c:vcela",
    n: "Alergie na včelí produkty (med, pyl, propolis, mateří kašička)",
    kw: "alergie med pyl propolis vcel",
    rx: /včel|propolis|mateří kašič|pylov/,
  },
  { k: "c:astma", n: "Astma", kw: "astma dusnost pruduskya", rx: /astma/ },
  {
    k: "c:stitna",
    n: "Nemoc štítné žlázy",
    kw: "stitna zlaza hashimoto hypotyreoza hypertyreoza",
    rx: /štítn|jód/,
  },
  { k: "c:epil", n: "Epilepsie", kw: "epilepsie zachvaty krece", rx: /epilep/ },
  {
    k: "c:vred",
    n: "Žaludeční vředy, pálení žáhy nebo reflux",
    kw: "vred zaludek palení zahy reflux gastritida",
    rx: /vřed|žáh|reflux/,
  },
  {
    k: "c:zluc",
    n: "Žlučové kameny nebo nemoc žlučníku",
    kw: "zlucnik zlucove kameny",
    rx: /žluč/,
  },
  {
    k: "c:hormon",
    n: "Nádor citlivý na hormony (prs, děloha, prostata) nebo endometrióza",
    kw: "rakovina prsu dělohy prostaty endometrioza hormony",
    rx: /na hormonech|na hormony|estrogen|rakovin[a-z]* prs|endometri|prostat/,
  },
  {
    k: "c:nizkytlak",
    n: "Nízký krevní tlak",
    kw: "nizky tlak hypotenze zavrate",
    rx: /snížit tlak|sníží tlak|snižuje tlak|snižovat tlak|nízk[a-z]* tlak/,
  },
  {
    k: "c:srdce",
    n: "Poruchy srdečního rytmu",
    kw: "arytmie busení srdce fibrilace",
    rx: /arytm|bušení|rytm/,
  },
  /* life situations – shown in "Další údaje", not among illnesses */
  {
    k: "c:otehot",
    n: "Snažím se otěhotnět",
    kw: "otehotnet plodnost planuji tehotenstvi",
    rx: /otěhot|těhotenství|těhotn/,
  },
  {
    k: "c:rizeni",
    n: "Řídím auto nebo obsluhuji stroje",
    kw: "rizeni auto stroje",
    rx: /neřiďte|ospal/,
  },
  { k: "c:alkohol", n: "Piji alkohol", kw: "alkohol pivo vino", rx: /alkohol/ },
  {
    k: "c:slunce",
    n: "Hodně se opaluji nebo chodím do solária",
    kw: "opalovani slunce solarium",
    rx: /slunc|fotosenz|solári/,
  },
  { k: "c:kojim", n: "Kojím", kw: "kojim kojeni", rx: /kojen/ },
  {
    k: "c:zakrok",
    n: "Čeká mě trhání zubu nebo zákrok s krvácením",
    kw: "trhani zubu zakrok odber",
    rx: /před operac|před zákrok/,
  },
  { k: "c:dite", n: "Vybírám pro dítě (do 12 let)", kw: "dite deti", rx: /^\b$/ },
  {
    k: "c:smeny",
    n: "Pracuji na noční směny",
    kw: "nocni smeny smenovy provoz",
    rx: /ospal|neřiďte|na spaní|uklidň|nespav/,
  },
  { k: "c:dieta", n: "Držím redukční dietu", kw: "dieta hubnu", rx: /projím|laxat|hubn|draslík/ },
  {
    k: "c:kava",
    n: "Piji hodně kávy nebo energetických nápojů",
    kw: "kava kofein energeticke napoje",
    rx: /kofein|kávou|kávy/,
  },
  {
    k: "c:sport",
    n: "Sportuji závodně (dopingové kontroly)",
    kw: "sport doping zavody",
    rx: /doping|test na drogy|THC/,
  },
  { k: "c:koureni", n: "Kouřím", kw: "kourim koureni cigarety", rx: /kuřák/ },
  { k: "c:senior", n: "Je mi přes 65 let", kw: "senior stari 65", rx: /^\b$/ },
];
/** Life situations ("Další údaje"): flags and CONDS keys that are not illnesses. */
export const LIFE = [
  "tehot",
  "c:kojim",
  "operace",
  "c:zakrok",
  "c:otehot",
  "c:dite",
  "c:rizeni",
  "c:alkohol",
  "c:smeny",
  "c:kava",
  "c:dieta",
  "c:slunce",
  "c:sport",
  "c:koureni",
  "c:senior",
];
/** A state that switches on warnings written for another key (zákrok = operace, dítě = dite). */
const ALIAS: Record<string, string> = { operace: "c:zakrok", dite: "c:dite" };
export const COND: Record<string, (typeof CONDS)[number]> = Object.fromEntries(
  CONDS.map((c) => [c.k, c]),
);

/** Flags that were removed from the profile; old saved values are ignored. */
const RETIRED = new Set(["dite"]);

export const RED: [RegExp, string][] = [
  [
    /sebevra|zabit se|nechci zit|ublizit si|vzit si zivot/,
    "Pokud myslíte na to, že si ublížíte, zavolejte prosím hned na Linku první psychické pomoci 116 123 (nonstop, zdarma) nebo na 155. Nejste na to sami.",
  ],
  [
    /bolest na hrud|boli.* na hrud|tlak na hrud|nemuzu dychat|nemohu dychat|dusim se|dusnost|ochrnu|nemuzu mluvit|bezvedom|zachvat krec|otok jazyk|otok krk|otekly jazyk|anafyla/,
    "Tohle může být stav ohrožující život. Volejte hned 155.",
  ],
  [
    /krev ve stolic|krev v moc|zvracim krev|vykasl.* krev|cerna stolic|silna bolest bricha|otrav|snedl.*jedovat|muchomurk/,
    "S tímhle bylinky ani houby nepomohou. Jděte co nejdřív k lékaři nebo na pohotovost; při otravě volejte Toxikologické informační středisko 224 919 293 nebo 155.",
  ],
  [
    /horeck.*(dite|ditet|miminko|kojen)|(dite|miminko|kojen).*horeck/,
    "Horečka u malého dítěte patří k dětskému lékaři. U kojence do 3 měsíců volejte lékaře hned.",
  ],
];

/* ---------- study index and evidence grading ---------- */
type Bucket = Record<string, Study[]>;
const BY: Record<string, Bucket> = {};
for (const s of D.studies)
  for (const sp of s.d == "u" ? [] : s.sp) {
    const o = BY[sp] ?? (BY[sp] = { _: [] });
    o["_"]!.push(s);
    for (const t of s.tp) (o[t] ?? (o[t] = [])).push(s);
  }
export const studies = (sp: string, tp?: string): Study[] => BY[sp]?.[tp || "_"] ?? [];
const NRX: Record<string, RegExp> = {};
for (const n of D.nem) NRX[n.k] = new RegExp(n.rx);
/** Studies for a condition: matched by the topic label and by the summary text (diacritics removed). */
const SNORM = new Map<Study, string>();
const snorm = (s: Study) => {
  let v = SNORM.get(s);
  if (v == null) SNORM.set(s, (v = norm(s.s)));
  return v;
};
export const nstudies = (sp: string, nk: string) =>
  studies(sp).filter((s) => NRX[nk]!.test(s.ind) || NRX[nk]!.test(snorm(s)));

/** A study of several herbs (or a mixture) says less about one herb. */
export const isMix = (s: Study) => s.sp.length > 1 || s.mx == 1;
/** Weight of a positive human study: a randomized trial with blinding or placebo and ≥ 30 people
 * counts fully, a smaller or open trial half. Reviews count fully. */
export const qualityW = (s: Study) =>
  s.st == "clinical_trial"
    ? /r/.test(s.q || "") && /[bp]/.test(s.q || "") && (s.po?.n ?? 0) >= 30
      ? 1
      : 0.5
    : s.st == "human_other"
      ? 0.5
      : 1;
/** Counted toward "doloženo": human studies of this herb alone, not observational (those show only
 * an association – "souvislost") and not mixtures (shown separately). */
export const counts = (s: Study) => HUM.includes(s.st) && s.st != "observational" && !isMix(s);
export function gradeOf(st: Study[]): Grade | null {
  const hpAll = st.filter((s) => HUM.includes(s.st) && s.d == "p" && s.st != "observational");
  const hp = hpAll.filter((s) => !isMix(s));
  const hn = st.filter((s) => counts(s) && s.d == "n").length;
  if (hp.length) {
    const W = hp.reduce((a, s) => a + qualityW(s), 0);
    const meta = hp.filter((s) => s.st == "meta_analysis").length;
    if (hn * 4 <= hp.length && (meta >= 2 || (meta >= 1 && W >= 6) || W >= 10)) return "S";
    const strong =
      meta >= 1 ||
      hp
        .filter((s) => s.st == "clinical_trial" || s.st == "systematic_review")
        .reduce((a, s) => a + qualityW(s), 0) >= 2;
    return strong && hn < hp.length ? "A" : "B";
  }
  // only mixtures or only observational studies: at most "B" / "C"
  if (hpAll.length) return "B";
  return st.some((s) => s.d == "p") ? "C" : null;
}
const GC = new Map<string, Grade | null>();
export function grade(sp: string, tp: string): Grade | null {
  const key = sp + "|" + tp;
  if (!GC.has(key)) GC.set(key, gradeOf(studies(sp, tp)));
  return GC.get(key) ?? null;
}
export function ngrade(sp: string, nk: string): Grade | null {
  const key = sp + "#" + nk;
  if (!GC.has(key)) GC.set(key, gradeOf(nstudies(sp, nk)));
  return GC.get(key) ?? null;
}
/** Human studies behind a result: single studies + the studies inside the largest review
 * (a review counts as 1 when its abstract does not say how many studies it pooled). Only the
 * largest review is added, so the same trials are not counted twice across reviews. */
export function humanCount(st: Study[]): number {
  const hum = st.filter(counts);
  const rev = hum.filter((s) => s.st == "meta_analysis" || s.st == "systematic_review");
  const single = hum.length - rev.length;
  return single + (rev.length ? Math.max(...rev.map((s) => s.po?.k ?? 1)) : 0);
}
export function rank(s: Study) {
  const i = HUM.indexOf(s.st);
  return (i < 0 ? 9 : i) * 2 + (s.d == "p" ? 0 : 1);
}
/** Shown as "Studie naznačují": prefer a single herb taken in a usual way with a real summary –
 * hospital injections, mixtures and one-word summaries ("Metaanalýza injekcí.") go last. */
const showPenalty = (s: Study) =>
  (s.po?.r?.includes("injekce") || /injek/i.test(s.s) ? 4 : 0) +
  (isMix(s) ? 2 : 0) +
  (s.s.length < 45 || /^Jde o /.test(s.s) || s.e ? 3 : 0);
export const bestOf = (st: Study[]) =>
  st
    .filter((s) => s.d == "p")
    .sort(
      (a, b) =>
        Number(!HUM.includes(a.st)) - Number(!HUM.includes(b.st)) ||
        Number(showPenalty(a) > 0) - Number(showPenalty(b) > 0) ||
        rank(a) - rank(b) ||
        showPenalty(a) - showPenalty(b) ||
        (b.y || 0) - (a.y || 0),
    )[0];
export const best = (sp: string, tp: string) => bestOf(studies(sp, tp));
function scoreOf(st: Study[], g: Grade | null) {
  const hp = st.filter((s) => HUM.includes(s.st) && s.d == "p" && s.st != "observational");
  // a mixture counts less than this herb alone, a small or open trial less than a good one
  const w = (s: Study) => (isMix(s) ? 0.3 : 1) * qualityW(s);
  return (
    (g == "S" ? 3000 : g == "A" ? 1000 : g == "B" ? 100 : 0) +
    hp.filter((s) => s.st == "meta_analysis").reduce((a, s) => a + 10 * w(s), 0) +
    hp.reduce((a, s) => a + w(s), 0)
  );
}
/** Form groups: what studies used (po.f) vs. what the app recommends (species formy). */
const GROUP: Record<string, string> = {
  caj: "čaj",
  odvar: "čaj",
  odvarb: "čaj",
  kapsle: "extrakt nebo kapsle",
  tableta: "extrakt nebo kapsle",
  extrakt: "extrakt nebo kapsle",
  prasek: "extrakt nebo kapsle",
  tinktura: "extrakt nebo kapsle",
  tinkb: "extrakt nebo kapsle",
  potravina: "rostlinu jako jídlo",
  jidlo: "rostlinu jako jídlo",
  koreni: "rostlinu jako jídlo",
  stava: "rostlinu jako jídlo",
  olej: "olej",
  mast: "přípravky na kůži",
  zevne: "přípravky na kůži",
  naplast: "přípravky na kůži",
};
/** "2 g/day", "1.2g" → "2 g denně", "1,2 g". */
export const czDose = (d: string) =>
  d
    .replace(/(\d),(\d{3})\b/g, "$1 $2")
    .replace(/(\d)\.(\d)/g, "$1,$2")
    .replace(/\bonce daily\b/gi, "1× denně")
    .replace(/\/kg\b/g, " na kg")
    .replace(/(\d)\s*(mg|g|ml|mL|µg|mcg|IU|kg)\b/g, "$1 $2")
    .replace(/\s*(\/|per )\s*(day|d)\b/gi, " denně")
    .replace(/\btwice daily\b/gi, "2× denně")
    .replace(/\bdaily\b/gi, "denně")
    .replace(/\bmL\b/g, "ml")
    .trim();
/** Extra facts for a result tile: doses tested (I3), form mismatch (I5), mixtures (I6),
 * observational studies (I4) and evidence older than 15 years (I9). */
export function evidenceNotes(st: Study[], formy?: string[]) {
  const hum = st.filter((s) => HUM.includes(s.st) && s.d == "p");
  const own = hum.filter((s) => s.st != "observational" && !isMix(s));
  const mix = hum.filter((s) => s.st != "observational" && isMix(s)).length;
  const obs = hum.filter((s) => s.st == "observational").length;
  const doses = [
    ...new Set(
      own
        .map((s) => s.po?.dv || s.dose)
        .filter((x): x is string => !!x)
        .map(czDose),
    ),
  ].slice(0, 3);
  const yrs = own.map((s) => s.y || 0).filter(Boolean);
  const old = yrs.length > 0 && Math.max(...yrs) < new Date().getFullYear() - 15;
  let formNote = "";
  const gs = own.flatMap((s) => [...new Set((s.po?.f ?? []).map((f) => GROUP[f]).filter(Boolean))]);
  const ours = new Set((formy ?? []).map((f) => GROUP[f]).filter(Boolean));
  if (gs.length >= 3 && ours.size) {
    const c = gs.reduce<Record<string, number>>((m, g) => ((m[g!] = (m[g!] || 0) + 1), m), {});
    const [top, n] = Object.entries(c).sort((x, y) => y[1] - x[1])[0]!;
    if (n / gs.length >= 0.6 && !ours.has(top) && !Object.keys(c).some((g) => ours.has(g)))
      formNote = `Studie zkoumaly hlavně ${top}, ne podání, které doporučujeme.`;
  }
  return { doses, mix, obs, old, formNote };
}
/** Babské léčitelství: human studies of this herb on this very use (not the whole area). */
const TRC = new Map<string, Study[]>();
export function tradStudies(t: [string, string, string, string, string?]): Study[] {
  const key = t[0] + "|" + t[3];
  let v = TRC.get(key);
  if (!v) {
    const rx = t[4] ? new RegExp(t[4]) : null;
    v = studies(t[0]).filter(
      (s) =>
        ["meta_analysis", "clinical_trial", "systematic_review"].includes(s.st) &&
        (rx ? rx.test(norm(s.ind)) || rx.test(snorm(s)) : s.tp.includes(t[2])),
    );
    TRC.set(key, v);
  }
  return v;
}
export const score = (sp: string, tp: string) => scoreOf(studies(sp, tp), grade(sp, tp));
export const nscore = (sp: string, nk: string) => scoreOf(nstudies(sp, nk), ngrade(sp, nk));
export const isHumanGrade = (g: Grade | null) => g == "S" || g == "A" || g == "B";

/* ---------- profile-based warnings ---------- */
/**
 * `hit`: unsuitable for this profile (own checkbox, or a possible interaction with a medicine
 * listed in `meds`). `soft`: a generic "affects some medicines" warning for someone who takes
 * medicines we cannot match more precisely.
 */
export type Warn = { f: string; t: string; hit: boolean; meds?: string[]; soft?: boolean };
export function warns(sp: string, prof: ReadonlySet<string>): Warn[] {
  const ms = medsIn(prof);
  const all: Warn[] = (D.warn[sp] ?? []).map(([f, t]) => {
    const by = medsHitting(ms, f, t);
    const own =
      (f != "*" && !RETIRED.has(f) && prof.has(f)) || (ALIAS[f] != null && prof.has(ALIAS[f]!));
    const low = t.toLowerCase();
    const cond = CONDS.some((c) => prof.has(c.k) && c.rx.test(low));
    const w: Warn = { f, t, hit: own || cond || by.length > 0 };
    if (by.length) w.meds = by.map((m) => m.n);
    if (!w.hit && f == "leky" && ms.length) w.soft = true;
    return w;
  });
  const lt = D.lt[sp];
  if (lt && lt.u != "bezpecne" && prof.has("jatra") && !all.some((w) => w.f == "jatra"))
    all.push({ f: "jatra", t: "Játra: " + lt.s, hit: true });
  return all;
}
/** Profile-wide general advice; anyone with a listed medicine also gets the "leky" advice. */
export const hasFlag = (prof: ReadonlySet<string>, f: string) =>
  prof.has(f) ||
  (medsIn(prof).length > 0 && (f == "leky" || medsIn(prof).some((m) => m.flags.includes(f))));
export const blocked = (k: string, prof: ReadonlySet<string>) => warns(k, prof).some((w) => w.hit);

export const U = (k: string) => D.use[k] ?? null;

/** URL slug for a species detail page, e.g. matricaria_chamomilla → matricaria-chamomilla. */
export const slug = (k: string) => k.replace(/_/g, "-");
export const unslug = (s: string) => s.replace(/-/g, "_");

/** For each chosen medicine, the herbs/mushrooms whose warnings name a possible interaction. */
export function interactions(
  meds: readonly string[],
): { med: Med; items: { k: string; t: string }[] }[] {
  return meds
    .map((mk) => MED[mk])
    .filter((m): m is Med => m != null)
    .map((med) => {
      const only = new Set([MED_PREFIX + med.k]);
      const items: { k: string; t: string }[] = [];
      for (const k of Object.keys(D.warn)) {
        if (!SP[k]) continue;
        const w = warns(k, only).find((x) => x.meds?.length);
        if (w) items.push({ k, t: w.t });
      }
      items.sort((a, b) => SP[a.k]!.cz.localeCompare(SP[b.k]!.cz, "cs"));
      return { med, items };
    });
}

/** Risk groups of a herb (from its warnings) – used so two herbs with the same risk are not
 * recommended together. */
const RISKS = ["krev", "cukr", "tlak", "jatra", "leky", "ledviny", "imuno"];
export const riskKeys = (k: string): string[] => [
  ...new Set((D.warn[k] ?? []).map((w) => w[0]).filter((f) => RISKS.includes(f))),
];
