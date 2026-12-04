// How common a herb is in everyday life in Czechia – used to order herbs with equally strong
// evidence (the common tea from the pharmacy before an imported rarity).
import { D, SP } from "./data";

/** Herbs found in everyday home use and common tea blends (most common first). */
const EVERYDAY = [
  "matricaria_chamomilla",
  "mentha_piperita",
  "melissa_officinalis",
  "tilia_cordata",
  "salvia_officinalis",
  "sambucus_nigra",
  "plantago_lanceolata",
  "thymus_serpyllum",
  "thymus_vulgaris",
  "rosa_canina",
  "urtica_dioica",
  "med",
  "allium_sativum",
  "zingiber_officinale",
  "valeriana_officinalis",
  "hypericum_perforatum",
  "echinacea_purpurea",
  "foeniculum_vulgare",
  "calendula_officinalis",
  "lavandula_angustifolia",
  "camellia_sinensis",
  "vaccinium_macrocarpon",
  "vaccinium_myrtillus",
  "achillea_millefolium",
  "silybum_marianum",
  "taraxacum_officinale",
  "equisetum_arvense",
  "humulus_lupulus",
  "crataegus",
  "betula_pendula",
  "alchemilla_vulgaris",
  "linum_usitatissimum",
  "plantago_ovata",
  "curcuma_longa",
  "cinnamomum",
  "avena_sativa",
  "olea_europaea",
  "allium_cepa",
  "cynara_scolymus",
  "aronia_melanocarpa",
  "hippophae_rhamnoides",
];
const RANK = new Map(EVERYDAY.map((k, i) => [k, i]));

/** Higher = more common in everyday life. */
export function commonness(k: string): number {
  const s = SP[k];
  if (!s) return 0;
  const r = RANK.get(k);
  return (
    (r != null ? 100 - r : 0) +
    (s.kat == "bylina" ? 6 : s.kat == "potr" || s.kat == "vcela" ? 4 : 0) +
    (s.cr ? 3 : 0) +
    (D.sukl?.sp[k]?.length ? 2 : 0)
  );
}
