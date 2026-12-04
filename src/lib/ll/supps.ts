// Vitamins, minerals and common supplements a user can add to "Léky, co používám", with the
// best-known clashes against medicines, profile conditions, herbs and each other.
// Wording follows the app rules ("studie naznačují…", "doporučuje se…"); texts need review by
// a pharmacist before release. Profile flags: "ds:<k>" taken regularly, "dsd:<k>" kept at home.

export const DS = "ds:";
export const DSD = "dsd:";

/** r = nekombinovat, y = opatrně, z = posiluje účinek, o = snižuje účinek, p = vhodná kombinace */
export type SuppSev = "r" | "y" | "z" | "o" | "p";
export type SuppRule = {
  /** med key (meds.ts), profile flag, "s:<supplement>", or herb key */
  w: string[];
  sev: SuppSev;
  t: string;
};
export type Supp = { k: string; n: string; aka: string; rules: SuppRule[] };

const BLOOD = ["warfarin", "noak", "heparin", "aspirin", "klopidogrel", "krev"];

export const SUPPS: Supp[] = [
  {
    k: "vit_c",
    n: "Vitamín C",
    aka: "vitamin c kyselina askorbova celaskon",
    rules: [
      {
        w: ["s:zelezo"],
        sev: "p",
        t: "Vitamín C zlepšuje vstřebávání železa – doporučuje se brát je spolu.",
      },
      {
        w: ["ledviny"],
        sev: "y",
        t: "Vysoké dávky (nad 1 g denně) mohou u sklonu ke ledvinovým kamenům riziko zvyšovat.",
      },
    ],
  },
  {
    k: "vit_d",
    n: "Vitamín D",
    aka: "vitamin d d3 cholekalciferol vigantol",
    rules: [
      {
        w: ["s:vit_k2", "s:horcik"],
        sev: "p",
        t: "Doporučuje se kombinovat s hořčíkem a vitamínem K2.",
      },
      {
        w: ["diuretika"],
        sev: "y",
        t: "S thiazidovými diuretiky může stoupnout vápník v krvi – vysoké dávky jen po poradě s lékařem.",
      },
      {
        w: ["digoxin"],
        sev: "y",
        t: "Vyšší vápník zvyšuje citlivost na digoxin – vysoké dávky jen po poradě s lékařem.",
      },
    ],
  },
  {
    k: "vit_k2",
    n: "Vitamín K (K1, K2)",
    aka: "vitamin k k2 mk7 menachinon",
    rules: [
      {
        w: ["warfarin"],
        sev: "r",
        t: "Vitamín K přímo ruší účinek warfarinu. Neužívejte bez dohody s lékařem.",
      },
    ],
  },
  {
    k: "vit_e",
    n: "Vitamín E",
    aka: "vitamin e tokoferol",
    rules: [
      { w: BLOOD, sev: "y", t: "Vysoké dávky (nad 400 IU) mohou zvyšovat sklon ke krvácení." },
      { w: ["operace"], sev: "y", t: "Vysoké dávky se doporučuje vysadit 2 týdny před operací." },
    ],
  },
  {
    k: "vit_b",
    n: "Vitamíny B (B-komplex, B12)",
    aka: "vitamin b b komplex b12 b6 kyselina listova folat",
    rules: [
      {
        w: ["metformin"],
        sev: "p",
        t: "Metformin dlouhodobě snižuje hladinu B12 – doplnění se často doporučuje.",
      },
      {
        w: ["epilepsie"],
        sev: "y",
        t: "Vysoké dávky kyseliny listové mohou snižovat účinek některých antiepileptik.",
      },
    ],
  },
  {
    k: "vit_a",
    n: "Vitamín A",
    aka: "vitamin a retinol",
    rules: [
      {
        w: ["c:koureni"],
        sev: "r",
        t: "Kuřákům se doplňky s beta-karotenem nedoporučují – ve velkých studiích zvyšovaly riziko rakoviny plic a zápalu plic.",
      },
      { w: ["tehot"], sev: "r", t: "Vysoké dávky vitamínu A v těhotenství mohou poškodit plod." },
    ],
  },
  {
    k: "horcik",
    n: "Hořčík",
    aka: "horcik magnesium magnezium magne b6",
    rules: [
      {
        w: ["s:zelezo", "s:zinek", "s:vapnik"],
        sev: "o",
        t: "Minerály si konkurují ve vstřebávání – doporučuje se brát je s odstupem 2 hodin.",
      },
      {
        w: ["stitna"],
        sev: "o",
        t: "Snižuje vstřebávání levothyroxinu – brát s odstupem aspoň 4 hodin.",
      },
      {
        w: ["ledviny"],
        sev: "y",
        t: "Při nemocných ledvinách se hořčík může hromadit – jen po poradě s lékařem.",
      },
    ],
  },
  {
    k: "vapnik",
    n: "Vápník",
    aka: "vapnik calcium kalcium",
    rules: [
      {
        w: ["s:zelezo", "s:zinek"],
        sev: "o",
        t: "Vápník snižuje vstřebávání železa a zinku – doporučuje se odstup 2 hodin.",
      },
      {
        w: ["stitna"],
        sev: "o",
        t: "Snižuje vstřebávání levothyroxinu – brát s odstupem aspoň 4 hodin.",
      },
      {
        w: ["digoxin", "diuretika"],
        sev: "y",
        t: "Vysoké dávky vápníku spolu s tímto lékem jen po poradě s lékařem.",
      },
    ],
  },
  {
    k: "zelezo",
    n: "Železo",
    aka: "zelezo iron ferrum tardyferon sorbifer",
    rules: [
      {
        w: ["stitna"],
        sev: "o",
        t: "Snižuje vstřebávání levothyroxinu – brát s odstupem aspoň 4 hodin.",
      },
      {
        w: ["camellia_sinensis", "coffea_arabica"],
        sev: "o",
        t: "Čaj a káva snižují vstřebávání železa – doporučuje se odstup 1–2 hodiny.",
      },
    ],
  },
  {
    k: "zinek",
    n: "Zinek",
    aka: "zinek zinc",
    rules: [
      {
        w: ["s:zelezo"],
        sev: "o",
        t: "Zinek a železo si konkurují ve vstřebávání – doporučuje se odstup 2 hodin.",
      },
    ],
  },
  {
    k: "selen",
    n: "Selen",
    aka: "selen selenium",
    rules: [
      {
        w: ["stitna"],
        sev: "p",
        t: "Studie naznačují přínos při autoimunitním zánětu štítné žlázy – dávku konzultujte s lékařem.",
      },
    ],
  },
  {
    k: "jod",
    n: "Jód",
    aka: "jod jodid jodisol",
    rules: [
      { w: ["stitna"], sev: "y", t: "Při nemoci štítné žlázy jód jen po poradě s endokrinologem." },
    ],
  },
  {
    k: "draslik",
    n: "Draslík",
    aka: "draslik kalium",
    rules: [
      {
        w: ["tlak"],
        sev: "y",
        t: "Některé léky na tlak (ACE inhibitory, sartany) draslík zadržují – doplňky jen po poradě s lékařem.",
      },
      {
        w: ["ledviny"],
        sev: "r",
        t: "Při nemocných ledvinách se draslík hromadí – doplňky jen po poradě s lékařem.",
      },
    ],
  },
  {
    k: "omega3",
    n: "Omega-3 (rybí olej)",
    aka: "omega 3 rybi olej epa dha fish oil",
    rules: [
      { w: BLOOD, sev: "y", t: "Vysoké dávky (nad 3 g denně) mohou zvyšovat sklon ke krvácení." },
      { w: ["tlak"], sev: "z", t: "Může mírně posílit snížení tlaku." },
    ],
  },
  {
    k: "q10",
    n: "Koenzym Q10",
    aka: "koenzym q10 coq10 ubichinon",
    rules: [
      { w: ["warfarin"], sev: "o", t: "Studie naznačují, že může snižovat účinek warfarinu." },
      {
        w: ["statiny"],
        sev: "p",
        t: "Statiny snižují hladinu Q10; doplnění se zkouší při bolestech svalů.",
      },
      { w: ["tlak"], sev: "z", t: "Může mírně posílit snížení tlaku." },
    ],
  },
  {
    k: "melatonin",
    n: "Melatonin",
    aka: "melatonin circadin",
    rules: [
      {
        w: ["c:senior"],
        sev: "y",
        t: "Ve vyšším věku hlídejte ranní ospalost a nejistotu při chůzi (riziko pádu).",
      },
      {
        w: ["c:smeny"],
        sev: "y",
        t: "Při noční směně neužívejte před prací – načasování melatoninu probírejte s lékárníkem.",
      },
      { w: ["spani", "antidepresiva"], sev: "z", t: "Může zesílit útlum a ospalost." },
      { w: ["warfarin"], sev: "y", t: "Ojediněle popsány změny srážlivosti – sledujte INR." },
    ],
  },
  {
    k: "5htp",
    n: "5-HTP",
    aka: "5 htp 5htp hydroxytryptofan",
    rules: [
      {
        w: ["antidepresiva"],
        sev: "r",
        t: "S antidepresivy hrozí serotoninový syndrom. Nekombinovat.",
      },
      {
        w: ["hypericum_perforatum", "griffonia_simplicifolia"],
        sev: "r",
        t: "Další zdroj serotoninu – hrozí serotoninový syndrom.",
      },
    ],
  },
  {
    k: "cbd",
    n: "CBD",
    aka: "cbd kanabidiol konopi",
    rules: [
      {
        w: ["warfarin", "epilepsie", "imunosupresiva"],
        sev: "y",
        t: "CBD mění odbourávání léků v játrech a může zvýšit jejich hladinu.",
      },
      { w: ["spani", "antidepresiva"], sev: "z", t: "Může zesílit útlum a ospalost." },
    ],
  },
  {
    k: "berberin",
    n: "Berberin",
    aka: "berberin berberine",
    rules: [
      {
        w: ["metformin", "antidiab", "inzulin"],
        sev: "z",
        t: "Snižuje cukr – s léky na cukrovku hrozí příliš nízká hladina.",
      },
      {
        w: ["imunosupresiva"],
        sev: "r",
        t: "Zvyšuje hladinu cyklosporinu a podobných léků. Nekombinovat.",
      },
      { w: ["tehot"], sev: "r", t: "V těhotenství a při kojení se nedoporučuje." },
    ],
  },
  {
    k: "kurkumin",
    n: "Kurkumin",
    aka: "kurkumin curcumin",
    rules: [
      { w: BLOOD, sev: "y", t: "Vysoké dávky mohou zvyšovat sklon ke krvácení." },
      {
        w: ["piper_nigrum"],
        sev: "p",
        t: "Piperin z pepře vstřebávání kurkuminu výrazně zlepšuje.",
      },
    ],
  },
  {
    k: "ginseng_ext",
    n: "Ženšen (extrakt)",
    aka: "zensen ginseng",
    rules: [
      { w: ["warfarin"], sev: "o", t: "Studie naznačují, že může snižovat účinek warfarinu." },
    ],
  },
  {
    k: "probiotika",
    n: "Probiotika",
    aka: "probiotika laktobacily biopron",
    rules: [
      {
        w: ["imunosupresiva", "onko"],
        sev: "y",
        t: "Při oslabené imunitě jen po poradě s lékařem.",
      },
    ],
  },
  {
    k: "kolagen",
    n: "Kolagen",
    aka: "kolagen collagen",
    rules: [],
  },
  {
    k: "glukosamin",
    n: "Glukosamin a chondroitin",
    aka: "glukosamin chondroitin",
    rules: [{ w: ["warfarin"], sev: "y", t: "Popsáno zesílení účinku warfarinu – sledujte INR." }],
  },
  {
    k: "maca_ext",
    n: "Maca",
    aka: "maca",
    rules: [
      {
        w: ["hrt", "antikoncepce"],
        sev: "y",
        t: "Může ovlivnit hormony – při hormonální léčbě opatrně.",
      },
    ],
  },
  {
    k: "goji_ext",
    n: "Goji",
    aka: "goji kustovnice",
    rules: [{ w: ["warfarin"], sev: "z", t: "Popsáno zesílení účinku warfarinu – sledujte INR." }],
  },
];

export const SUPP: Record<string, Supp> = Object.fromEntries(SUPPS.map((s) => [s.k, s]));

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ");

export function searchSupps(q: string, max = 5): Supp[] {
  const n = fold(q).trim();
  if (n.length < 2) return [];
  return SUPPS.filter(
    (s) =>
      fold(s.n + " " + s.aka)
        .split(/\s+/)
        .some((w) => w.startsWith(n)) || fold(s.n).includes(n),
  ).slice(0, max);
}

export type SuppHit = { sev: SuppSev; t: string; with: string };

/**
 * The rules of one supplement that apply to what the user has: medicines (keys), profile flags,
 * other supplements and herbs (keys, with names for display).
 */
export function suppHits(
  k: string,
  have: { meds: string[]; prof: ReadonlySet<string>; supps: string[]; herbs: string[] },
  name: (w: string) => string,
): SuppHit[] {
  const s = SUPP[k];
  if (!s) return [];
  const out: SuppHit[] = [];
  const has = (w: string) =>
    w.startsWith("s:")
      ? have.supps.includes(w.slice(2)) && w.slice(2) != k
      : have.meds.includes(w) || have.prof.has(w) || have.herbs.includes(w);
  for (const r of s.rules) {
    const on = r.w.filter(has);
    if (on.length) out.push({ sev: r.sev, t: r.t, with: [...new Set(on.map(name))].join(", ") });
  }
  // rules written on the other supplement that point at this one
  for (const o of have.supps) {
    if (o == k || !SUPP[o]) continue;
    for (const r of SUPP[o]!.rules)
      if (r.w.includes("s:" + k) && !out.some((x) => x.t == r.t))
        out.push({ sev: r.sev, t: r.t, with: SUPP[o]!.n });
  }
  if (have.prof.has("c:sport"))
    out.push({
      sev: "y",
      t: "Doplňky stravy mohou být znečištěné zakázanými látkami – závodníci volte výrobky s certifikací pro sport.",
      with: name("c:sport"),
    });
  const rank: Record<SuppSev, number> = { r: 0, y: 1, o: 2, z: 3, p: 4 };
  return out.sort((a, b) => rank[a.sev] - rank[b.sev]);
}

export const SUPP_LABEL: Record<SuppSev, [string, string]> = {
  r: ["🔴 nekombinovat", "ix-r"],
  y: ["🟡 opatrně", "ix-y"],
  z: ["↑ posiluje účinek", "ix-z"],
  o: ["↓ snižuje účinek", "ix-o"],
  p: ["✓ vhodná kombinace", "ix-ok"],
};
