// One source for "how well it gets into the body": general rules per form of use, shown in the
// herb detail ("Možnosti použití a jak se vstřebávají") and, when relevant, in Moje zdraví.
// Texts written by Claude from the absorption studies – to be reviewed by a pharmacist.

/** General absorption rules for each form of use. */
export const FORM_TIPS: Record<string, string[]> = {
  kapsle: [
    "Látky rozpustné v tucích (kurkumin, CBD, ženšen, vitaminy D, E, K a A) berte s jídlem, které obsahuje tuk.",
    "U některých bylin existují lépe vstřebatelné formy – fytozom, s piperinem nebo enterosolventní kapsle.",
  ],
  extrakt: [
    "Látky rozpustné v tucích berte s jídlem, které obsahuje tuk.",
    "Standardizovaný extrakt má stálou dávku – studie většinou zkoumaly právě extrakty.",
  ],
  prasek: ["Rozmíchejte ve vodě nebo v jídle; s trochou tuku se vstřebá lépe."],
  caj: [
    "Čaj nepijte k jídlu bohatému na železo – polyfenoly jeho vstřebání snižují. Pijte ho mezi jídly.",
    "Látky, které tělo rychle vylučuje, působí lépe, když dávku rozdělíte na 2–3× denně.",
  ],
  odvarb: ["Vařením se z kořenů a kůry uvolní víc látek; silice se ale ztrácí."],
  odvar: ["Beta-glukany z hub se uvolní jen dlouhým varem (30–60 minut)."],
  tinkb: ["Vstřebává se rychle už v ústech a žaludku. Kapky vždy ředit ve vodě."],
  tinktura: ["Vstřebává se rychle už v ústech a žaludku. Kapky vždy ředit ve vodě."],
  sirup: ["Na kašel působí i tím, že obalí sliznici – po užití chvíli nepijte."],
  koreni: ["Tuk v jídle zlepšuje vstřebání látek rozpustných v tucích (kurkuma, paprika, zázvor)."],
  jidlo: [
    "Tuk v jídle zlepšuje vstřebání látek rozpustných v tucích.",
    "Čerstvě rozdrcený syrový česnek je spolehlivější zdroj účinných látek než tablety.",
  ],
  olej: ["Na kůži a při inhalaci se vstřebá rychle; vnitřně jen přípravky k tomu určené."],
  zevne: ["Působí hlavně v místě použití, do krve se dostane jen málo."],
};

/** Ready-made product: icon and an orientation price range by its pharmaceutical form (SÚKL code). */
const PRODUCT_FORM: [RegExp, string, string, string][] = [
  [/^SPC/, "🍵", "čaj", "orientačně 50–120 Kč"],
  [/TBL|CPS|PAS/, "💊", "tablety nebo kapsle", "orientačně 120–350 Kč"],
  [/SIR/, "🍯", "sirup", "orientačně 100–220 Kč"],
  [/GTT|SOL|LIQ/, "💧", "kapky nebo roztok", "orientačně 100–250 Kč"],
  [/SPR/, "💨", "sprej", "orientačně 120–250 Kč"],
  [/UNG|CRM|GEL/, "🧴", "mast, krém nebo gel", "orientačně 90–220 Kč"],
];

export function productForm(f: string): { ic: string; n: string; price: string } {
  const r = PRODUCT_FORM.find(([rx]) => rx.test(f));
  return r ? { ic: r[1], n: r[2], price: r[3] } : { ic: "💊", n: "přípravek", price: "" };
}

/** Best product first: only this plant, then sold without prescription, then more pack sizes. */
const VRANK: Record<string, number> = { F: 0, V: 1, R: 2 };
export function bestFirst<T extends { combo: boolean; v: string; sizes: string[]; name: string }>(
  items: T[],
): T[] {
  return [...items].sort(
    (a, b) =>
      Number(a.combo) - Number(b.combo) ||
      (VRANK[a.v] ?? 3) - (VRANK[b.v] ?? 3) ||
      b.sizes.length - a.sizes.length ||
      a.name.localeCompare(b.name, "cs"),
  );
}
