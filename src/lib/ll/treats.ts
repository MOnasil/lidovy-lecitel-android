// What a medicine is for ("léčí …"), in plain words. Catalogue medicines use their key; any
// other SÚKL medicine uses its ATC group (D.sla: product name → ATC level 3, D.atc: names).
// Some groups also imply a profile flag, so herbs that clash with the condition are marked
// even when the user only typed the medicine.
import { D } from "./data";
import { MED } from "./meds";

const BY_MED: Record<string, string> = {
  warfarin: "ředí krev (prevence sraženin)",
  noak: "ředí krev (prevence sraženin)",
  heparin: "ředí krev (prevence sraženin)",
  aspirin: "ředí krev, tlumí bolest",
  klopidogrel: "ředí krev (po infarktu, stentu)",
  tlak: "vysoký krevní tlak",
  diuretika: "vysoký tlak, otoky",
  digoxin: "srdeční selhání, arytmie",
  statiny: "vysoký cholesterol",
  metformin: "cukrovka 2. typu",
  antidiab: "cukrovka",
  inzulin: "cukrovka",
  antidepresiva: "deprese, úzkost",
  spani: "nespavost, úzkost",
  epilepsie: "epilepsie, nervová bolest",
  antikoncepce: "antikoncepce",
  hrt: "potíže přechodu",
  stitna: "štítná žláza",
  imunosupresiva: "tlumí imunitu (po transplantaci, autoimunita)",
  chemo: "nádorová onemocnění",
  nsaid: "bolest, zánět, horečka",
  paracetamol: "bolest, horečka",
};

/** ATC prefixes (most specific first) → plain words and an implied profile flag. */
const BY_ATC: [string, string, string?][] = [
  ["A02", "pálení žáhy, žaludek"],
  ["A03", "křeče a potíže trávení"],
  ["A04", "nevolnost"],
  ["A05", "žlučník, játra"],
  ["A06", "zácpa"],
  ["A07", "průjem, střeva"],
  ["A09", "trávení"],
  ["A10", "cukrovka", "cukr"],
  ["A11", "vitamíny"],
  ["A12", "minerály"],
  ["B01", "ředí krev", "krev"],
  ["B03", "chudokrevnost"],
  ["C01", "srdce", "tlak"],
  ["C02", "vysoký krevní tlak", "tlak"],
  ["C03", "vysoký tlak, otoky", "tlak"],
  ["C05", "žíly, hemoroidy"],
  ["C07", "vysoký tlak, srdce", "tlak"],
  ["C08", "vysoký krevní tlak", "tlak"],
  ["C09", "vysoký krevní tlak", "tlak"],
  ["C10", "vysoký cholesterol"],
  ["D01", "plísně kůže"],
  ["D06", "kožní infekce"],
  ["D07", "záněty kůže, ekzém"],
  ["D", "kožní potíže"],
  ["G03A", "antikoncepce"],
  ["G03", "hormony"],
  ["G04", "močové cesty, prostata"],
  ["H02", "záněty (kortikoidy)"],
  ["H03", "štítná žláza"],
  ["J01", "bakteriální infekce (antibiotika)"],
  ["J02", "plísňové infekce"],
  ["J05", "virové infekce"],
  ["J07", "očkování"],
  ["L01", "nádorová onemocnění", "onko"],
  ["L02", "nádorová onemocnění", "onko"],
  ["L04", "tlumí imunitu", "imuno"],
  ["M01", "bolest, zánět"],
  ["M02", "bolest svalů a kloubů"],
  ["M03", "svalové napětí"],
  ["M04", "dna"],
  ["M05", "řídnutí kostí"],
  ["N02", "bolest, horečka"],
  ["N03", "epilepsie"],
  ["N04", "Parkinsonova nemoc"],
  ["N05B", "úzkost"],
  ["N05C", "nespavost"],
  ["N05", "psychické potíže"],
  ["N06A", "deprese"],
  ["N06", "paměť, soustředění"],
  ["N07", "nervový systém"],
  ["R01", "rýma, ucpaný nos"],
  ["R02", "bolest v krku"],
  ["R03", "astma, dýchání"],
  ["R05", "kašel"],
  ["R06", "alergie"],
  ["S01", "oči"],
  ["S02", "uši"],
];

const fold = (s: string) => s.trim().toUpperCase();
const SLA = new Map(Object.entries(D.sla ?? {}).map(([n, c]) => [fold(n), c]));

function atcOf(name: string): string | undefined {
  const n = fold(name);
  return SLA.get(n) ?? SLA.get(n.split(" ")[0]!);
}

/** "léčí …" text for a catalogue medicine key. */
export const treatsMed = (k: string): string | null => BY_MED[k] ?? MED[k]?.g.toLowerCase() ?? null;

/** "léčí …" text for any medicine name; null when SÚKL does not know it. */
export function treatsName(name: string): string | null {
  const c = atcOf(name);
  if (!c) return null;
  const hit = BY_ATC.find(([p]) => c.startsWith(p));
  return hit ? hit[1] : (D.atc?.[c] ?? null);
}

/** Profile flags implied by medicines typed as plain names (e.g. a blood thinner → "krev"). */
export function impliedFlags(names: readonly string[]): string[] {
  const out = new Set<string>();
  for (const n of names) {
    const c = atcOf(n);
    const f = c ? BY_ATC.find(([p]) => c.startsWith(p))?.[2] : undefined;
    if (f) out.add(f);
  }
  return [...out];
}
