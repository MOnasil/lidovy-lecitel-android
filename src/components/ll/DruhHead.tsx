import { useEffect, useRef, useState } from "react";
import {
  D,
  GL,
  HUM,
  SP,
  TOP,
  fmt,
  grade,
  humanCount,
  evidenceNotes,
  kat,
  score,
  studies,
  type Warn,
} from "@/lib/ll/data";
import { ABSORB } from "@/lib/ll/absorb";
import { FORM_TIPS, bestFirst, productForm } from "@/lib/ll/vstrebani";
import {
  PRICE_KC,
  READY_SRC,
  formSources,
  growInfo,
  pharmacyItems,
  pharmacyText,
  whenHowOften,
  type PharmItem,
} from "@/lib/ll/display";
import { hasPhoto, photoUrl } from "@/lib/ll/photos";
import type { Grade, Species } from "@/lib/ll/types";
import { FBUY, FICON, MineRow, StudyItem, gotoForm, poSummary } from "./common";
import { scrollToAnchor } from "@/lib/ll/jump";

/** Background tint of each form icon (light, matches the Poradce chips). */
const FCOLOR: Record<string, string> = {
  caj: "#FAEEDA",
  odvar: "#FAEEDA",
  odvarb: "#FAEEDA",
  tinkb: "#E6F1FB",
  tinktura: "#E6F1FB",
  zevne: "#E1F5EE",
  sirup: "#FBEAF0",
  koreni: "#FAECE7",
  kapsle: "#EEEDFE",
  extrakt: "#EEEDFE",
  olej: "#EAF3DE",
  prasek: "#FAECE7",
  jidlo: "#EAF3DE",
};

/** Short label of a form for the round icons. */
export const FSHORT: Record<string, string> = {
  caj: "Nálev",
  odvar: "Odvar",
  odvarb: "Odvar",
  tinkb: "Tinktura",
  tinktura: "Tinktura",
  zevne: "Zevně",
  sirup: "Sirup",
  koreni: "Koření",
  kapsle: "Kapsle",
  extrakt: "Extrakt",
  olej: "Silice",
  prasek: "Prášek",
  jidlo: "Jídlo",
};

/** How well a form gets into the body: 3 = good, 2 = medium, 1 = weak or local effect.
 *  Capsules usually hold plain powdered herb, so they are "medium" like tea; only extracts and tinctures are "good". */
const FABS: Record<string, [number, string]> = {
  kapsle: [2, "Vstřebání střední (prášek z byliny)"],
  extrakt: [3, "Vstřebání dobré"],
  tinkb: [3, "Vstřebání dobré"],
  tinktura: [3, "Vstřebání dobré"],
  caj: [2, "Vstřebání střední"],
  odvar: [2, "Vstřebání střední"],
  odvarb: [2, "Vstřebání střední"],
  sirup: [2, "Vstřebání střední"],
  koreni: [2, "Vstřebá se s jídlem"],
  jidlo: [2, "Vstřebá se s jídlem"],
  prasek: [2, "Vstřebání střední"],
  olej: [3, "Působí přímo v místě – vhodné"],
  sprej: [3, "Působí přímo na sliznici nosu"],
  zevne: [3, "Působí přímo v místě – vhodné"],
};

/** Forms whose plain version follows the herb's own absorption study result. */
const PLAIN_FORMS = new Set([
  "kapsle",
  "prasek",
  "caj",
  "odvar",
  "odvarb",
  "sirup",
  "koreni",
  "jidlo",
]);
const SPECIAL = /speciáln|fytozom|micel|emulz|lecitin|mikroniz|cyklodextrin|standardiz/i;

/** Absorption of one form of one herb; absorption studies (ABSORB) override the generic table. */
export function formAbs(k: string, f: string): [number, string] {
  const base = FABS[f] ?? [2, "Vstřebání střední"];
  const ab = ABSORB[k];
  if (!ab || f == "olej" || f == "zevne") return base;
  const lvl = ab.v == "dobrá" ? 3 : ab.v == "střední" ? 2 : 1;
  if (f == "kapsle" && lvl < 3 && ab.k && SPECIAL.test(ab.k))
    return [2, "Běžné kapsle slabé, speciální formy dobré"];
  if (PLAIN_FORMS.has(f)) {
    const n = Math.min(lvl, base[0]);
    return n == 1
      ? [1, "Běžná forma: vstřebání slabé"]
      : n == 2
        ? [2, "Vstřebání střední"]
        : [3, "Vstřebání dobré"];
  }
  // extracts / tinctures: special forms named in the study help where plain ones are weak
  if (lvl < 3 && ab.k && SPECIAL.test(ab.k)) return [3, "Speciální forma: vstřebání dobré"];
  return lvl == 3
    ? [3, "Vstřebání dobré"]
    : lvl == 2
      ? [2, "Vstřebání střední"]
      : [1, "Vstřebání slabé"];
}

/** Which forms the dosing text (based on studies) names, so those come first. */
const FORM_WORDS: [string, RegExp][] = [
  ["extrakt", /extrakt|standardiz/i],
  ["kapsle", /kaps|tablet|extrakt|standardiz/i],
  ["tinktura", /tinktur|kapky/i],
  ["tinkb", /tinktur|kapky/i],
  ["caj", /nálev|čaj/i],
  ["odvar", /odvar/i],
  ["odvarb", /odvar/i],
  ["sirup", /sirup/i],
  ["olej", /olej/i],
  ["zevne", /mast|krém|gel|zevně|obklad|kloktá|výplach|ústní/i],
  ["prasek", /prášek/i],
  ["jidlo", /jídl|zelenin|ovoc|plody/i],
  ["koreni", /kořen[ií]/i],
];
export function studyFormRank(k: string, f: string): number {
  const t = String(D.use[k]?.[0] ?? "");
  const rx = FORM_WORDS.find((x) => x[0] == f)?.[1];
  if (!rx) return 99;
  // a sentence that names the form only to say it works poorly does not count
  let pos = 0;
  for (const sen of t.split(/(?<=[.;])\s+/)) {
    const m = sen.search(rx);
    if (m >= 0 && !/málo|špatně|nedoporuč|ne\s+dlouhodob|méně účinn/i.test(sen)) return pos + m;
    pos += sen.length + 1;
  }
  return 99;
}

export const TICON: Record<string, string> = {
  unava: "⚡",
  stres: "😌",
  spanek: "🌙",
  alergie: "🤧",
  imunita: "🛡️",
  plice: "🫁",
  traveni: "🍽️",
  hlava: "🤕",
  kloub: "🦴",
  svaly: "💪",
  rany: "🩹",
  vlasy: "💇",
  oci: "👁️",
  usi: "👂",
  zily: "🦵",
  nohy: "🦶",
  tehot: "🤰",
  cesty: "🧳",
  sport: "🏃",
  stari: "⏳",
  nos: "👃",
  plodnost: "💞",
  stitna: "🦋",
  kuze: "🧴",
  srdce: "❤️",
  cukr: "🩸",
  pamet: "🧠",
  zeny: "♀️",
  muzi: "♂️",
  ledviny: "💧",
  jatra: "🫀",
  zuby: "🦷",
  onko: "🎗️",
};

const GCLS: Record<Grade, string> = { S: "ev-s", A: "ev-a", B: "ev-b", C: "ev-c" };
const GDOTS: Record<Grade, number> = { S: 3, A: 2, B: 1, C: 0 };
const GWORD: Record<Grade, string> = {
  S: "silně doloženo",
  A: "doloženo",
  B: "první důkazy",
  C: "jen pokusy",
};
/** Topic tiles shown before "Další účinky". */
const TOP_N = 5;
const MONTHS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

function plural(n: number, one: string, few: string, many: string) {
  return n == 1 ? one : n < 5 ? few : many;
}

/** Photo with up to three thumbnails; tapping the big photo zooms it. */
function HeadPic({ k }: { k: string }) {
  const [img, setImg] = useState(0);
  const s = SP[k]!;
  // only photos that really exist (have a URL) are offered
  const files = (D.ph[k] ?? []).map((_, j) => String(j + 1)).filter((f) => photoUrl(k, f));
  if (!files.length || !hasPhoto(k)) return null;
  const i = Math.min(img, files.length - 1);
  const big = photoUrl(k, files[i]!)!;
  return (
    <div
      className="hd-picw"
      data-gallery={JSON.stringify(
        files.map((f, j) => {
          const c = D.ph[k]?.[j];
          // the credit (author, licence) is shown in the enlarged view only
          return { s: photoUrl(k, f), a: c?.a ?? "", l: c?.l ?? "", p: c?.p ?? "" };
        }),
      )}
    >
      <a href={big} data-zoom={big} className="hd-pic">
        <img src={big} alt={s.cz} width={300} height={300} />
        <span className="hd-info" aria-hidden="true">
          ⓘ
        </span>
        {files.length > 1 ? (
          <span className="hd-cnt">
            {i + 1}/{files.length}
          </span>
        ) : null}
      </a>
      {files.length > 1 ? (
        <div className="hd-gal">
          {files.slice(0, 3).map((f, j) => (
            <button
              key={f}
              type="button"
              aria-pressed={j == i}
              aria-label={`Fotka ${j + 1}`}
              onClick={() => setImg(j)}
            >
              <img src={photoUrl(k, f)!} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Longer description: first sentence visible, the rest behind "více ▾". */

/** Photo credit line (required by the photo licences). */
export function PhotoCredit({ k }: { k: string }) {
  const p = D.ph[k]?.[0];
  if (!p || !hasPhoto(k)) return null;
  return (
    <p className="hd-credit">
      ©{" "}
      <a href={p.p} target="_blank" rel="noopener" title="Fotka na Wikimedia Commons">
        {p.a}
      </a>
      ,{" "}
      {p.lu ? (
        <a href={p.lu} target="_blank" rel="noopener">
          {p.l}
        </a>
      ) : (
        p.l
      )}
    </p>
  );
}

/** Price and growing-in-Czechia mini tiles under the photo. */
function HeadFacts({ k }: { k: string }) {
  const u = D.use[k];
  const gi = growInfo(k);
  if (!u) return null;
  return (
    <div className="hd-facts">
      <div className="hd-fact">
        <span className="tile-h">👛 Cena za měsíc</span>
        <b>{PRICE_KC[u[3]] ?? D.price[u[3]]}</b>
        <small>{pharmacyText(k) ?? u[4]}</small>
      </div>
      {gi ? (
        gi.lvl != "N" && D.garden[k] ? (
          <button
            type="button"
            className="hd-fact hd-fact-btn"
            onClick={() => scrollToAnchor("pestovani")}
          >
            <span className="tile-h">🌱 Pěstování v ČR ›</span>
            <b className={`gl-${gi.lvl}`}>{gi.label}</b>
            <small>{gi.text}</small>
          </button>
        ) : (
          <div className="hd-fact">
            <span className="tile-h">🌱 Pěstování v ČR</span>
            <b className={`gl-${gi.lvl}`}>{gi.label}</b>
            <small>{gi.text}</small>
          </div>
        )
      ) : null}
    </div>
  );
}

/** Coloured form icons (tea, capsules…): one column up to 3 forms, two columns from 4. */
export function FormIcons({
  s,
  jump,
  onPick,
  row,
  grid2,
  bare,
}: {
  s: Species;
  /** icons with labels, no heading – in a row next to the heart (they wrap when long) */
  bare?: boolean;
  /** long name next to it: 2 icons per row (2×2) instead of one long row */
  grid2?: boolean;
  jump?: boolean;
  /** one horizontal row (detail header, next to the name) */
  row?: boolean;
  /** Clicking a form opens something else (e.g. the detail page at that form). */
  onPick?: (f: string) => void;
}) {
  if (!s.formy || !s.formy.length) return null;
  const fs = [...s.formy].sort((a, b) => (FABS[b]?.[0] ?? 2) - (FABS[a]?.[0] ?? 2)).slice(0, 6);
  if (bare)
    return (
      <div className="fo-bare" aria-label="Podání">
        {fs.map((f) => {
          const n = FSHORT[f] || D.forms[f]?.[0] || f;
          return (
            <button
              key={f}
              type="button"
              className="fo-b"
              aria-label={n}
              onClick={(e) => {
                e.stopPropagation();
                if (onPick) onPick(f);
                else gotoForm("f-" + f);
              }}
            >
              <span
                className="hd-fo"
                style={{ background: FCOLOR[f] || "#F1EFE8" }}
                aria-hidden="true"
              >
                {FICON[f] || "•"}
              </span>
              <span className="fo-l">{n}</span>
            </button>
          );
        })}
      </div>
    );
  return (
    <div className={`hd-forms${row ? " row" : ""}`}>
      <div className="hd-forms-h">Podání</div>
      <div
        className={`hd-fgrid ${row ? "r" : fs.length > 3 ? "c2" : "c1"}${grid2 && fs.length > 2 ? " g2" : ""}`}
      >
        {fs.map((f) => {
          const inner = (
            <>
              <span
                className="hd-fo"
                style={{ background: FCOLOR[f] || "#F1EFE8" }}
                aria-hidden="true"
              >
                {FICON[f] || "•"}
              </span>
              {FSHORT[f] || D.forms[f]?.[0]}
            </>
          );
          return jump || onPick ? (
            <button
              key={f}
              type="button"
              className="hd-f"
              onClick={(e) => {
                e.stopPropagation();
                if (onPick) onPick(f);
                else gotoForm("f-" + f);
              }}
            >
              {inner}
            </button>
          ) : (
            <span key={f} className="hd-f">
              {inner}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Description next to the photo; longer texts are clamped to the photo height with "více". */
function HeadDesc({ text, ln }: { text: string; ln?: string[] | undefined }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  // with a photo: only as many whole lines as fit next to it, "více…" on the line level with
  // the photo's bottom edge
  const [maxH, setMaxH] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    const pic = el?.closest(".hd-row")?.querySelector<HTMLElement>(".hd-picc");
    if (!el || !pic) return;
    const fit = () => {
      const lh = parseFloat(getComputedStyle(el.querySelector(".hd-desc") ?? el).lineHeight) || 18;
      const lines = Math.max(2, Math.floor((pic.offsetHeight - lh) / lh));
      setMaxH(lines * lh);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(pic);
    return () => ro.disconnect();
  }, [text]);
  useEffect(() => {
    const el = ref.current;
    if (el && !open) setLong(el.scrollHeight > el.clientHeight + 4);
  }, [text, open, maxH]);
  return (
    <div className="hd-txt">
      <div
        ref={ref}
        className={`hd-desc-w${open ? " open" : ""}`}
        style={!open && maxH ? { maxHeight: maxH } : undefined}
      >
        <p className="hd-desc">{text}</p>
        {ln && ln.length ? <p className="hd-ln">Lidově: {ln.join(", ")}</p> : null}
      </div>
      {long || open ? (
        <button type="button" className="linkish hd-more-b" onClick={() => setOpen((v) => !v)}>
          {open ? "méně" : "více…"}
        </button>
      ) : null}
    </div>
  );
}

/** Header card: name with the forms of use beside it, then the photo with the whole description. */
export function HeadCard({ s, extra }: { s: Species; extra?: React.ReactNode }) {
  const u = D.use[s.k];
  const text = [s.popis, D.zaj?.[s.k]]
    .filter(Boolean)
    .map((t) => t!.trim().replace(/([^.!?…])$/, "$1."))
    .join(" ");
  const mine = (
    <MineRow
      k={s.k}
      compact
      share={{
        title: `${s.cz} – Lidový léčitel`,
        text: `${s.cz.split(" (")[0]}: na co pomáhá podle studií`,
      }}
    />
  );
  return (
    <section className="hd card-l">
      <div className="hd-top">
        <div className="hd-ttl">
          <h2 className="hd-name">{s.cz}</h2>
          <span className="hd-lat">{s.lat}</span>
        </div>
        <FormIcons s={s} jump row grid2={s.cz.length > 16} />
      </div>
      {hasPhoto(s.k) ? null : <div className="hd-sub">{mine}</div>}
      <div className="hd-row">
        {hasPhoto(s.k) ? (
          <div className="hd-picc">
            <HeadPic k={s.k} />
            {mine}
          </div>
        ) : null}
        <HeadDesc text={text} ln={s.ln} />
      </div>
      <HeadFacts k={s.k} />
      {u && (u[1] || u[2]) ? (
        <div className="hd-when">
          <span aria-hidden="true">🕒</span> {whenHowOften(u)}
        </div>
      ) : null}
      {extra}
    </section>
  );
}

/** "What it helps with and how well it is backed by studies" – one tile per topic. */
export function EvidenceCard({ k }: { k: string }) {
  const gs = TOP.map((t) => [t, grade(k, t.k)] as const)
    .filter((x): x is readonly [(typeof TOP)[number], Grade] => x[1] != null)
    .sort((a, b) => score(k, b[0].k) - score(k, a[0].k));
  if (!gs.length) return null;
  const sp = SP[k];
  const sure = gs.filter((x) => x[1] != "C");
  const less = gs.filter((x) => x[1] == "C");
  const tile = (t: (typeof TOP)[number], g: Grade) => {
    const st = studies(k, t.k).filter((x) => x.d == "p");
    const hum = st.filter((x) => HUM.includes(x.st));
    const n = humanCount(st);
    const en = evidenceNotes(st, sp?.formy);
    const verb = n == 1 ? "naznačuje" : n < 5 ? "naznačují" : "naznačuje";
    const detail =
      g == "C"
        ? `Zatím jen pokusy v laboratoři a na zvířatech (${st.length} ${plural(st.length, "studie", "studie", "studií")})`
        : g == "S"
          ? `Doloženo ${fmt(n)} ${n == 1 ? "studií" : "studiemi"} na lidech`
          : `Přínos ${verb} ${fmt(n)} ${plural(n, "studie", "studie", "studií")} na lidech`;
    const all = studies(k, t.k)
      .filter((x) => (x.d == "p" || x.d == "m") && !x.e)
      .sort(
        (a, b) =>
          Number(HUM.includes(b.st)) - Number(HUM.includes(a.st)) || (b.y ?? 0) - (a.y ?? 0),
      );
    return (
      <details key={t.k} className="ev-d">
        <summary className={`ev ${GCLS[g]}`}>
          <span className="ev-ic" aria-hidden="true">
            {TICON[t.k] || "🌿"}
          </span>
          <div className="ev-t">
            <b>{t.n}</b>
            <small>{detail}</small>
            {g != "C" && en.formNote ? <small className="ev-note">{en.formNote}</small> : null}
            {g != "C" && en.old ? (
              <small className="ev-note">
                Všechny studie jsou starší než 15 let, novější zatím chybí.
              </small>
            ) : null}
            {g != "C" && poSummary(hum) ? <small className="ev-po">{poSummary(hum)}</small> : null}
          </div>
          <span className="ev-strength">
            <span className="ev-dots" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <i key={i} className={i < GDOTS[g] ? "on" : ""} />
              ))}
            </span>
            <span className="ev-word">{GWORD[g]}</span>
          </span>
        </summary>
        <div className="ev-src">
          {all.length ? (
            all.slice(0, 25).map((x) => <StudyItem key={x.i} s={x} />)
          ) : (
            <p className="note">Zdroje k tomuto účinku zatím nemáme.</p>
          )}
          {all.length > 25 ? (
            <p className="note">
              Dalších {all.length - 25} {plural(all.length - 25, "studii", "studie", "studií")}{" "}
              najdete níže v části Studie.
            </p>
          ) : null}
        </div>
      </details>
    );
  };
  return (
    <section className="card-l">
      <h3 className="cl-h">Na co pomáhá a jak je to doloženo</h3>
      {sure.length ? (
        sure.slice(0, TOP_N).map((x) => tile(x[0], x[1]))
      ) : (
        <p className="note">Zatím žádný účinek ověřený na lidech.</p>
      )}
      {sure.length > TOP_N || (sure.length && less.length) ? (
        <details>
          <summary>
            Další účinky ({sure.length - Math.min(sure.length, TOP_N) + less.length})
          </summary>
          {sure.slice(TOP_N).map((x) => tile(x[0], x[1]))}
          {less.map((x) => tile(x[0], x[1]))}
        </details>
      ) : null}
      {!sure.length ? less.slice(0, 4).map((x) => tile(x[0], x[1])) : null}
    </section>
  );
}

/** One 12-month bar: sowing and harvest in two colours, a diagonal split when both fall in one month. */
export function MonthBar({ sow, harvest }: { sow: number[]; harvest: number[] }) {
  return (
    <div className="mbar" role="img" aria-label="Kalendář setí a sklizně">
      {MONTHS.map((n, i) => {
        const v = sow.includes(i + 1);
        const h = harvest.includes(i + 1);
        return (
          <span key={n} className={v && h ? "b" : v ? "v" : h ? "s" : ""} title={MON_NAMES[i]}>
            {n}
          </span>
        );
      })}
    </div>
  );
}
const MON_NAMES = [
  "leden",
  "únor",
  "březen",
  "duben",
  "květen",
  "červen",
  "červenec",
  "srpen",
  "září",
  "říjen",
  "listopad",
  "prosinec",
];

export function MonthLegend() {
  return (
    <p className="mleg">
      <i className="v" /> zasít &nbsp; <i className="s" /> sklízet &nbsp; <i className="b" /> obojí
    </p>
  );
}

/** When to sow and harvest in one row – shown only for herbs that can be grown in Czechia. */
export function MonthCard({ k }: { k: string; fungus?: boolean }) {
  const g = D.garden[k];
  const gi = growInfo(k);
  if (!g || !gi || gi.lvl == "N") return null;
  const sow = g[4];
  const harvest = g[5].length ? g[5] : D.months[k] || [];
  if (!sow.length && !harvest.length) return null;
  return (
    <section className="card-l">
      <h3 className="cl-h">Kdy zasít a kdy sklízet</h3>
      <MonthBar sow={sow} harvest={harvest} />
      <MonthLegend />
      {g[6] ? <p className="mleg">Sklízí se: {g[6]}</p> : null}
    </section>
  );
}

/** Growing + price tiles, absorption meter and the warning tile. */
export function FactTiles({ w, risks }: { k: string; w: Warn[]; risks: number }) {
  const nWarn = w.length + (risks ? 1 : 0);
  if (!nWarn) return null;
  return (
    <button type="button" className="card-l warn-tile" onClick={() => scrollToAnchor("pozor")}>
      <span aria-hidden="true">⚠️</span>
      <span>
        <b>Pozor ({nWarn})</b>
        <small>
          {w
            .slice(0, 2)
            .map((x) => x.t.split(/[.–]/)[0]!.trim())
            .join(" · ") || "Rizika popsaná ve studiích"}
        </small>
      </span>
    </button>
  );
}

/** "Možnosti použití a jak se vstřebají": forms split into buy / make at home, each with an absorption meter. */
/** Name of a home form when bought ready-made. */
const READY_NAME: Record<string, string> = {
  caj: "Porcovaný čaj",
  odvar: "Čaj",
  odvarb: "Čaj",
  tinkb: "Tinktura",
  zevne: "Mast nebo gel",
};

/** "Léky, extrakty a čaje" – what this herb can be bought as (only what is really listed). */
function buyTitle(fb: string[], ready: string[], meds: boolean) {
  const has = (l: string[], fs: string[]) => fs.some((f) => l.includes(f));
  const parts = [
    meds ? "léky" : "",
    has(fb, ["kapsle", "extrakt", "tinktura", "prasek"]) || has(ready, ["tinkb"]) ? "extrakty" : "",
    has(ready, ["caj", "odvar", "odvarb"]) ? "čaje" : "",
    has(fb, ["sirup"]) ? "sirupy" : "",
    has(fb, ["olej"]) ? "oleje" : "",
    has(ready, ["zevne"]) ? "masti" : "",
    has(fb, ["sprej"]) ? "spreje" : "",
  ].filter(Boolean);
  if (!parts.length) return "Koupit hotové";
  const s = parts.length > 1 ? parts.slice(0, -1).join(", ") + " a " + parts.at(-1) : parts[0]!;
  return s[0]!.toUpperCase() + s.slice(1);
}

export function FormsAbsorb({ s }: { s: Species }) {
  const ab = ABSORB[s.k];
  const abLvl = ab ? (ab.v == "dobrá" ? 3 : ab.v == "střední" ? 2 : 1) : 0;
  // forms used in studies first (in the order the dosing text names them), then by absorption
  const byAbs = (a: string, b: string) =>
    studyFormRank(s.k, a) - studyFormRank(s.k, b) || formAbs(s.k, b)[0] - formAbs(s.k, a)[0];
  const ph = pharmacyItems(s.k, s.formy);
  const fb = s.formy.filter((f) => FBUY.includes(f)).sort(byAbs);
  const fh = s.formy.filter((f) => !FBUY.includes(f)).sort(byAbs);
  // home forms that also exist ready-made (a registered tea, an ointment) are listed under "Koupit hotové"
  const ready = fh.filter((f) => ph.some((x) => x.form == f));
  // products without a form of use join the first pharmacy list – one list, not two
  const other = ph.filter((x) => !x.form);
  const firstPh = [...fb, ...ready].find((f) => ph.some((x) => x.form == f));
  const item = (f: string, mode: "buy" | "home" | "ready" = FBUY.includes(f) ? "buy" : "home") => {
    const F = D.forms[f];
    if (!F) return null;
    const src = mode == "ready" ? READY_SRC : formSources(s.k, f);
    const a = formAbs(s.k, f);
    const used = studyFormRank(s.k, f) < 99;
    return (
      <div key={mode + f} className="fa" id={mode == "ready" ? `f-${f}-hotove` : `f-${f}`}>
        <span className="hd-fo" style={{ background: FCOLOR[f] || "#F1EFE8" }} aria-hidden="true">
          {FICON[f] || "•"}
        </span>
        <div>
          <b className="fa-n">{mode == "ready" ? `${READY_NAME[f] ?? F[0]} z lékárny` : F[0]}</b>
          <p>{F[1]}</p>
          <div className="fa-src">
            {src.map((x) => (
              <span key={x.t} className="src-chip">
                <span aria-hidden="true">{x.ic}</span> {x.t}
              </span>
            ))}
          </div>
          <div className="fa-ab">
            <span className={`ameter sm a${a[0]}`} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className={`fa-pill a${a[0]}`}>{a[1]}</span>
            {used ? <span className="fa-used">✓ použito ve studiích</span> : null}
          </div>
          <details className="fa-tips-d">
            <summary>Jak to užívat, aby se dobře vstřebalo ▾</summary>
            <p className="fa-note">
              {F[2]} <b>Kdy:</b> {F[3]}
            </p>
            {FORM_TIPS[f]?.length ? (
              <ul className="fa-tips">
                {FORM_TIPS[f]!.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            ) : null}
          </details>
          {mode == "home" ? null : (
            <PharmList items={ph.filter((x) => x.form == f).concat(f == firstPh ? other : [])} />
          )}
        </div>
      </div>
    );
  };
  return (
    <section className="card-l" id="formy">
      <h3 className="cl-h">Možnosti použití a jak se vstřebávají</h3>
      {ab ? (
        <div className={`fa-herb a${abLvl}`}>
          <div className="fa-ab">
            <span className={`ameter sm a${abLvl}`} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <b>
              Vstřebávání této {kat(s)[1]}: {ab.v}
            </b>
          </div>
          <p>{ab.s}</p>
          {ab.k ? (
            <p>
              <b>S čím kombinovat:</b> {ab.k}
            </p>
          ) : null}
        </div>
      ) : null}
      {fb.length || ready.length ? (
        <>
          <h4 className="fgrp">🛍️ {buyTitle(fb, ready, ph.length > 0)}</h4>
          {fb.map((f) => item(f, "buy"))}
          {ready.map((f) => item(f, "ready"))}
        </>
      ) : null}
      {fh.length ? (
        <>
          <h4 className="fgrp">🏠 Připravit doma</h4>
          {fh.map((f) => item(f, "home"))}
        </>
      ) : null}
      {other.length && !firstPh ? (
        <div className="fa-other">
          <PharmList items={other} />
        </div>
      ) : null}
      <p className="note">
        Formy, které používaly studie, jsou uvedeny jako první. Kapsle s práškem z byliny se
        vstřebávají podobně jako čaj; lépe se vstřebávají extrakty a tinktury. Kde existují studie
        vstřebávání, řídíme se jimi. Masti, oleje a kloktadla působí přímo v místě použití.
      </p>
      {ph.length ? (
        <p className="note ph-note">
          Přípravky schválené Státním ústavem pro kontrolu léčiv. Nahoře je přípravek jen s touto
          rostlinou, volně prodejný – nejde o doporučení konkrétní značky. Ceny jsou orientační.
          Před užitím si přečtěte příbalový leták nebo se poraďte s lékárníkem. Zdroj: SÚKL,
          otevřená data, stav k {D.sukl!.stav.split("-").reverse().join(". ").replace(/^0/, "")}.
        </p>
      ) : s.formy.some((f) => f == "kapsle" || f == "extrakt") ? (
        <p className="note ph-note">
          💊 V lékárnách a drogeriích se prodává hlavně jako <b>doplněk stravy</b> (tablety, kapky,
          sirup). Doplňky stravy nejsou v databázi léčiv SÚKL, a proto je tu nevypisujeme. Vybírejte
          podle složení a obsahu účinných látek na obalu – s výběrem poradí lékárník.
        </p>
      ) : null}
      {D.jvn?.[s.k]?.length ? (
        <details className="jvn">
          <summary>⚠️ Pozor, jen v názvu ({D.jvn[s.k]!.length})</summary>
          <p className="note">
            Tyto přípravky mají v názvu „{(s.cz.split(" (")[0] ?? s.cz).toLowerCase()}“, ale podle
            registrace tuto rostlinu neobsahují.
          </p>
          <ul className="ph-list">
            {D.jvn[s.k]!.slice(0, 12).map(([n, l]) => (
              <li key={n}>
                <b>{n}</b>
                <span className="note">
                  {" "}
                  –{" "}
                  {l.length
                    ? `obsahuje ${l.join(", ")}`
                    : "potravina pro zvláštní lékařské účely, jen příchuť"}
                </span>
              </li>
            ))}
          </ul>
          {D.jvn[s.k]!.length > 12 ? (
            <p className="note">a dalších {D.jvn[s.k]!.length - 12}</p>
          ) : null}
        </details>
      ) : null}
    </section>
  );
}

const VYDEJ: Record<string, string> = {
  F: "bez receptu",
  V: "bez receptu s omezením",
  R: "na recept",
};

/** Pharmacy products for one form of use: the best one shown, the rest on request. */
function PharmList({
  items,
  label = "Přípravky v lékárně",
}: {
  items: PharmItem[];
  label?: string;
}) {
  const [all, setAll] = useState(false);
  if (!items.length) return null;
  const sorted = bestFirst(items);
  const shown = all ? sorted : sorted.slice(0, 1);
  return (
    <div className="ph-list ph-open">
      <div className="ph-lbl">
        {label} ({items.length})
      </div>
      {shown.map((p) => {
        const pf = productForm(p.sf);
        return (
          <div key={p.name + p.sf} className="ph-item ph-row">
            <span className="ph-ic" aria-hidden="true" title={pf.n}>
              {pf.ic}
            </span>
            <span className="ph-t">
              <b>{p.name}</b>
              <span className="note">
                {VYDEJ[p.v] ?? p.v}
                {p.sizes.length ? ` · balení ${p.sizes.join(", ")}` : ""}
                {pf.price ? ` · ${pf.price}` : ""}
              </span>
            </span>
          </div>
        );
      })}
      {items.length > shown.length ? (
        <button type="button" className="chip sm" onClick={() => setAll(true)}>
          Zobrazit další ({items.length - shown.length})
        </button>
      ) : null}
    </div>
  );
}

/** Collapsible section row with icon, title and count. */
export function Sec({
  icon,
  title,
  n,
  id,
  open,
  warn,
  children,
}: {
  icon: string;
  title: string;
  n?: number;
  id?: string;
  open?: boolean;
  /** red heading (warnings) */
  warn?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details className={`sec${warn ? " sec-warn" : ""}`} id={id} open={open}>
      <summary>
        <span aria-hidden="true">{icon}</span>
        <span className="sec-t">{title}</span>
        {n ? <span className="sec-n">{n}</span> : null}
      </summary>
      <div className="sec-b">{children}</div>
    </details>
  );
}
