// F2: herbs and supplements on the user's lists that push the same way (additive effects).
// Wording follows the app rules; texts need review by a pharmacist.
import { D, SP } from "./data";
import { SUPP } from "./supps";

type Eff = { k: string; t: string; flag?: string; herbs?: string[]; supps: string[] };
const EFF: Eff[] = [
  {
    k: "krev",
    flag: "krev",
    t: "ředí krev nebo zpomalují srážení – spolu se zvyšuje riziko krvácení (modřiny, krvácení z dásní, před operací)",
    supps: ["omega3", "vit_e", "kurkumin", "ginseng_ext"],
  },
  {
    k: "cukr",
    flag: "cukr",
    t: "snižují cukr v krvi – spolu může cukr klesnout víc, hlavně s léky na cukrovku",
    supps: ["berberin", "ginseng_ext"],
  },
  {
    k: "tlak",
    flag: "tlak",
    t: "ovlivňují krevní tlak – spolu i s léky na tlak sledujte hodnoty",
    supps: ["q10"],
  },
  {
    k: "spanek",
    t: "zklidňují a navozují spánek – spolu mohou způsobit větší ospalost (pozor při řízení)",
    herbs: [
      "valeriana_officinalis",
      "melissa_officinalis",
      "passiflora_incarnata",
      "humulus_lupulus",
      "lavandula_angustifolia",
      "piper_methysticum",
      "withania_somnifera",
      "scutellaria_baicalensis",
    ],
    supps: ["melatonin", "5htp", "cbd"],
  },
  {
    k: "jatra",
    flag: "jatra",
    t: "mohou zatěžovat játra – nekombinujte je dlouhodobě a při potížích s játry se poraďte s lékařem",
    supps: ["kurkumin"],
  },
];
const hasFlag = (k: string, f: string) => (D.warn[k] ?? []).some((w) => w[0] == f);

export type Additive = { k: string; t: string; names: string[] };
/** Groups of ≥ 2 items from the lists with the same effect. */
export function additive(herbs: string[], supps: string[]): Additive[] {
  const H = [...new Set(herbs)].filter((k) => SP[k]);
  const S = [...new Set(supps)].filter((k) => SUPP[k]);
  const out: Additive[] = [];
  for (const e of EFF) {
    const names = [
      ...H.filter((k) => (e.flag && hasFlag(k, e.flag)) || e.herbs?.includes(k)).map(
        (k) => SP[k]!.cz,
      ),
      ...S.filter((k) => e.supps.includes(k)).map((k) => SUPP[k]!.n),
    ];
    if (names.length >= 2) out.push({ k: e.k, t: e.t, names });
  }
  return out;
}
