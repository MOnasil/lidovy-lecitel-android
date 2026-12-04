import { Fragment, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  D,
  GL,
  SP,
  STL,
  U,
  bestOf,
  fmt,
  grade,
  gradeOf,
  hasFlag,
  isMix,
  slug,
  tradStudies,
  type Warn,
} from "@/lib/ll/data";
import { drugLabel, pharmacyText, whenHowOften } from "@/lib/ll/display";
import { scrollToAnchor } from "@/lib/ll/jump";
import { photo, photoUrl } from "@/lib/ll/photos";
import { useApp } from "@/lib/ll/store";
import { riskOf } from "@/lib/ll/risks";
import { herbCard } from "@/lib/ll/shareCard";
import { onToast, showToast, type ToastMsg } from "@/lib/ll/toast";
import type { AbsItem, Grade, IxItem, Species, Study, Use } from "@/lib/ll/types";

export const cap1 = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function Pill({ g }: { g: Grade }) {
  return <span className={`pill g${g}`}>{GL[g]}</span>;
}

export function Thumb({ s, nozoom }: { s: Species; nozoom?: boolean }) {
  const p = photo(s.k);
  return p ? (
    <img
      className="thumb"
      data-zoom={nozoom ? undefined : (photoUrl(s.k, "1") ?? p)}
      src={p}
      alt=""
      loading="lazy"
      width={56}
      height={56}
    />
  ) : null;
}

const BACK_KEY = "ll-back";
/** Remember which card the user opened, so coming back scrolls to it again. */
export function rememberBack(k: string) {
  try {
    sessionStorage.setItem(BACK_KEY, JSON.stringify({ p: window.location.pathname, k }));
  } catch {
    /* storage blocked */
  }
}
/** The card to return to on this page, if the user left it for a herb detail. */
export function backTarget(path: string): string | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(BACK_KEY) ?? "null") as {
      p: string;
      k: string;
    } | null;
    return v && v.p == path ? v.k : null;
  } catch {
    return null;
  }
}
/** After returning to a page: scroll the remembered card into view (retrying while the page renders). */
export function restoreBack(path: string) {
  const k = backTarget(path);
  if (!k) return;
  let n = 0;
  const tick = () => {
    const el = document.querySelector<HTMLElement>(`[data-sp="${CSS.escape(k)}"]`);
    if (el) {
      el.scrollIntoView({ block: "center" });
      try {
        sessionStorage.removeItem(BACK_KEY);
      } catch {
        /* storage blocked */
      }
    } else if (++n < 12) window.setTimeout(tick, 80);
  };
  window.setTimeout(tick, 60);
}

export function SpeciesLink({
  k,
  children,
  className,
  "aria-label": ariaLabel,
}: {
  k: string;
  children: React.ReactNode;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <Link
      to="/atlas/$druh"
      params={{ druh: slug(k) }}
      className={className}
      aria-label={ariaLabel}
      data-sp={k}
      onClick={() => rememberBack(k)}
    >
      {children}
    </Link>
  );
}

/** Species avatar + Czech and Latin name, linked to the detail page. */
/** Name followed by a trailing element (heart) glued to the last word, so it never drifts right on a wrap. */
export function Glued({ text, after }: { text: string; after?: React.ReactNode }) {
  if (!after) return <>{text}</>;
  const i = text.lastIndexOf(" ");
  return (
    <>
      {i > 0 ? text.slice(0, i + 1) : ""}
      <span className="glued">
        {i > 0 ? text.slice(i + 1) : text}
        {"\u00a0"}
        {after}
      </span>
    </>
  );
}

export function Who({
  s,
  sub,
  picLink,
  extra,
  after,
  side,
}: {
  s: Species;
  /** floated to the right of the name (the name wraps around it, or goes below when too long) */
  side?: React.ReactNode;
  sub?: React.ReactNode;
  picLink?: boolean;
  extra?: React.ReactNode;
  after?: React.ReactNode;
}) {
  return (
    <div className="who">
      {picLink ? (
        <SpeciesLink k={s.k} className="who-pic" aria-label={`${s.cz} – přehled v atlasu`}>
          <Thumb s={s} nozoom />
        </SpeciesLink>
      ) : (
        <Thumb s={s} />
      )}
      <div>
        {side ? <div className="who-side">{side}</div> : null}
        <h3>
          {after ? (
            <>
              {s.cz.includes(" ") ? (
                <SpeciesLink k={s.k}>{s.cz.slice(0, s.cz.lastIndexOf(" ") + 1)}</SpeciesLink>
              ) : null}
              <span className="glued">
                <SpeciesLink k={s.k}>{s.cz.slice(s.cz.lastIndexOf(" ") + 1)}</SpeciesLink>
                {"\u00a0"}
                {after}
              </span>
            </>
          ) : (
            <SpeciesLink k={s.k}>{s.cz}</SpeciesLink>
          )}
        </h3>
        <div className="lat">{sub ?? s.lat}</div>
        {extra}
      </div>
    </div>
  );
}

export function GeneralAlerts() {
  const { prof } = useApp();
  return (
    <>
      {D.general
        .filter((g) => hasFlag(prof, g[0]))
        .map((g) => (
          <div key={g[0]} className="alert warn">
            <b>Týká se vás:</b> {g[1]}
          </div>
        ))}
    </>
  );
}

export function DoiLink({
  doi,
  ti,
  label = "zdroj",
}: {
  doi?: string | undefined;
  ti?: string | undefined;
  label?: string;
}) {
  if (!doi && ti)
    return (
      <a
        href={`https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(`"${ti}"[ti]`)}`}
        target="_blank"
        rel="noopener"
      >
        {label}
      </a>
    );
  if (!doi) return null;
  return (
    <a href={`https://doi.org/${doi}`} target="_blank" rel="noopener">
      {label}
    </a>
  );
}

const PO_F: Record<string, string> = {
  kapsle: "kapsle",
  tableta: "tablety",
  tinktura: "tinktura",
  caj: "čaj nebo nálev",
  sirup: "sirup",
  prasek: "prášek",
  stava: "šťáva",
  olej: "olej",
  mast: "mast, krém nebo gel",
  ustni_voda: "ústní voda",
  zubni_pasta: "zubní pasta",
  sprej: "sprej",
  inhalace: "inhalace",
  naplast: "náplast nebo obklad",
  cipek: "čípek nebo vaginální přípravek",
  potravina: "jako jídlo",
  zvykacka: "žvýkačka",
  koupel: "koupel",
  klystyr: "klystýr",
  kapky: "kapky",
  pastilka: "pastilky",
  extrakt: "extrakt",
};
const PO_R: Record<string, string> = {
  usty: "ústy",
  kuze: "na kůži",
  v_ustech: "v ústech",
  inhalace: "vdechováním",
  vaginalne: "vaginálně",
  do_nosu: "do nosu",
  oci: "do očí",
  injekce: "injekcí nebo infuzí",
};
const PO_P: Record<string, string> = {
  list: "list",
  koren: "kořen",
  oddenek: "oddenek",
  kvet: "květ",
  semeno: "semena",
  plod: "plod",
  nat: "nať",
  kura: "kůra",
  pupen: "pupeny",
  plodnice: "plodnice",
  pryskyrice: "pryskyřice",
};
const DUR: Record<string, [string, string, string]> = {
  day: ["den", "dny", "dní"],
  week: ["týden", "týdny", "týdnů"],
  month: ["měsíc", "měsíce", "měsíců"],
};
function czDur(du: string): string {
  const m = du.match(/(\d+)\s*(day|week|month)/i);
  if (!m) return "";
  const n = Number(m[1]);
  const f = DUR[m[2]!.toLowerCase()]!;
  return `${n} ${n == 1 ? f[0] : n < 5 ? f[1] : f[2]}`;
}
/** "Podání: kapsle, ústy · kořen · 120 lidí · 8 týdnů" from the abstract (only what was found). */
export function poText(s: Study): string {
  const po = s.po;
  if (!po) return "";
  const forms = (po.f ?? []).filter((f) => f != "extrakt" || (po.f ?? []).length == 1);
  const parts: string[] = [];
  const how = [
    ...forms.slice(0, 2).map((f) => PO_F[f] ?? f),
    ...(po.r ?? []).slice(0, 1).map((r) => PO_R[r] ?? r),
  ];
  if (how.length) parts.push("podání: " + how.join(", "));
  if (po.p?.length)
    parts.push(
      "část rostliny: " +
        po.p
          .slice(0, 2)
          .map((x) => PO_P[x] ?? x)
          .join(", "),
    );
  if (po.k) parts.push(fmt(po.k) + " " + (po.k == 1 ? "studie" : po.k < 5 ? "studie" : "studií"));
  if (po.n) parts.push(fmt(po.n) + " " + (po.n == 1 ? "člověk" : po.n < 5 ? "lidé" : "lidí"));
  if (po.du) {
    const d = czDur(po.du);
    if (d) parts.push(d);
  }
  return parts.join(" · ");
}

/** "Testováno na asi 1 240 lidech · nejčastěji kapsle, ústy" for a set of human studies. */
export function poSummary(st: Study[]): string {
  const trials = st.filter((s) => s.st == "clinical_trial" && s.po?.n);
  const ppl = trials.reduce((a, s) => a + (s.po!.n ?? 0), 0);
  const cnt = (arr: (string[] | undefined)[], skip?: string) => {
    const c: Record<string, number> = {};
    for (const a of arr) for (const x of a ?? []) if (x != skip) c[x] = (c[x] ?? 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  // up to 3 forms actually named in the studies (most often first); nothing when unknown
  const fc: Record<string, number> = {};
  for (const s of st) for (const x of s.po?.f ?? []) if (x != "extrakt") fc[x] = (fc[x] ?? 0) + 1;
  const forms = Object.entries(fc)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([x]) => PO_F[x] ?? x);
  const r = cnt(st.map((s) => s.po?.r));
  const out: string[] = [];
  if (ppl)
    out.push(
      `${trials.length > 1 ? "Celkem zkoumáno asi" : "Zkoumáno"} ${fmt(ppl)} ${ppl == 1 ? "člověk" : ppl < 5 ? "lidé" : "lidí"}`,
    );
  if (forms.length || r)
    out.push(
      "Nejčastější podání: " +
        [forms.join(", "), r ? (forms.length ? `(${PO_R[r]})` : PO_R[r]) : ""]
          .filter(Boolean)
          .join(" "),
    );
  return out.join(" · ");
}

export function StudyItem({ s }: { s: Study }) {
  const pt = poText(s);
  return (
    <div className="study">
      <div>
        {s.s}
        {isMix(s) && s.sp.length == 1 ? <span className="mix-note"> (směs více látek)</span> : null}
      </div>
      {pt ? <div className="meta po">{pt}</div> : null}
      <div className="meta">
        {STL[s.st] || "výzkum"}
        {s.st == "observational" ? " (jen souvislost, ne důkaz účinku)" : ""}
        {s.q
          ? " · " +
            [
              s.q.includes("r") ? "s náhodným rozdělením" : "",
              s.q.includes("b") ? "zaslepená" : "",
              s.q.includes("p") ? "s placebem" : "",
            ]
              .filter(Boolean)
              .join(", ")
          : ""}
        {s.y ? " · " + s.y : ""}
        {s.doi || s.ti ? (
          <>
            {" · "}
            <DoiLink doi={s.doi} ti={s.ti} />
          </>
        ) : null}
      </div>
    </div>
  );
}

export function HowShort({ k }: { k: string }) {
  const u = U(k);
  if (!u) return null;
  return (
    <div className="howto">
      <div>
        <span>Nejlépe</span>
        {u[0]}
      </div>
      <div>
        <span>Kdy a jak často</span>
        {whenHowOften(u)}
      </div>
    </div>
  );
}

export const FBUY = ["kapsle", "extrakt", "tinktura", "sirup", "prasek", "olej", "sprej"];
export const FICON: Record<string, string> = {
  caj: "🍵",
  odvar: "☕",
  odvarb: "☕",
  tinkb: "💧",
  tinktura: "💧",
  zevne: "🩹",
  sirup: "🍯",
  koreni: "🌶️",
  kapsle: "💊",
  extrakt: "💊",
  olej: "🫒",
  prasek: "🥣",
  jidlo: "🥗",
  sprej: "👃",
};

export function gotoForm(id: string) {
  scrollToAnchor(id);
}

export function FormChips({ s }: { s: Species }) {
  if (!s.formy || !s.formy.length) return null;
  return (
    <div className="fchips">
      {s.formy.map((f) => (
        <button key={f} type="button" className="fchip" onClick={() => gotoForm("f-" + f)}>
          {FICON[f] || "•"} {D.forms[f]?.[0]}
        </button>
      ))}
    </div>
  );
}

export function FormRow({ f, anchor }: { f: string; anchor?: boolean }) {
  const F = D.forms[f];
  if (!F) return null;
  return (
    <div className={anchor ? "row frow" : "row stack"} id={anchor ? `f-${f}` : undefined}>
      <b>
        {anchor && FICON[f] ? FICON[f] + " " : ""}
        {F[0]}.
      </b>{" "}
      {F[1]}
      <div className="note mt-1">
        <b>Vstřebání:</b> {F[2]} <b>Kdy:</b> {F[3]}
      </div>
    </div>
  );
}

/** Preparation forms split into "buy ready-made" and "prepare at home", with scroll anchors. */
export function FormsSplit({ s }: { s: Species }) {
  const fb = s.formy.filter((f) => FBUY.includes(f));
  const fh = s.formy.filter((f) => !FBUY.includes(f));
  return (
    <>
      {fb.length ? (
        <>
          <h4 className="fgrp">Koupit hotové</h4>
          <div className="rows">
            {fb.map((f) => (
              <FormRow key={f} f={f} anchor />
            ))}
          </div>
        </>
      ) : null}
      {fh.length ? (
        <>
          <h4 className="fgrp">Připravit doma</h4>
          <div className="rows">
            {fh.map((f) => (
              <FormRow key={f} f={f} anchor />
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}

export function FormsList({ s }: { s: Species }) {
  return (
    <div className="rows">
      {s.formy.map((f) => (
        <FormRow key={f} f={f} />
      ))}
    </div>
  );
}

/* ---------- traditional (folk) uses with the science verdict ---------- */
export function verdict(sp: string, tp: string): [string, string] {
  const g = grade(sp, tp);
  return g == "S"
    ? ["gS", "Doloženo mnoha studiemi na lidech"]
    : g == "A"
      ? ["gA", "Studie to podporují"]
      : g == "B"
        ? ["gB", "První studie to naznačují"]
        : g == "C"
          ? ["gM", "Zatím jen pokusy v laboratoři"]
          : ["gN", "Studie to zatím nepotvrdily"];
}

/** A folk use judged only by human studies on this very use (surveys and other areas do not count). */
export function tradVerdict(t: TradT): {
  cls: string;
  label: string;
  best?: Study | undefined;
  mix: boolean;
} {
  const st = tradStudies(t);
  const g = gradeOf(st);
  const b = bestOf(st);
  const cls = g == "S" ? "gS" : g == "A" ? "gA" : g == "B" ? "gB" : "gN";
  const label =
    g == "S"
      ? "Doloženo mnoha studiemi na lidech"
      : g == "A"
        ? "Studie to podporují"
        : g == "B"
          ? "První studie to naznačují"
          : "Studie to zatím nepotvrdily";
  return { cls, label, best: g ? b : undefined, mix: !!b && isMix(b) };
}
export type TradT = [string, string, string, string, string?];

export function UseItem({ t }: { t: TradT }) {
  const v = tradVerdict(t);
  return (
    <div className={`use ${v.cls}`}>
      <div className="uh">
        <b>{cap1(t[3])}</b>
        <span className={`pill ${v.cls}`}>{v.label}</span>
      </div>
      <p>
        <b>Tradičně:</b> {t[1]}
      </p>
      {v.best ? (
        <p className="note">
          <b>Co naznačují studie:</b> {v.best.s}
          {v.mix ? " (studie se směsí více bylin)" : ""}
        </p>
      ) : (
        <p className="note">
          <b>Co na to studie:</b> V naší databázi zatím není studie s lidmi přímo na tuto radu s
          příznivým výsledkem. Neznamená to, že rada nefunguje – jen ji věda zatím nepotvrdila.
        </p>
      )}
    </div>
  );
}

const ABS_ICON: Record<string, string> = { p: "✓", n: "✗", m: "≈", r: "!" };

export function AbsList({
  items,
  labels,
  fallback,
}: {
  items: AbsItem[];
  labels: Record<string, string>;
  fallback: string;
}) {
  return (
    <ul className="abs">
      {items.map((x, i) => (
        <li key={i}>
          <b>{ABS_ICON[x.d] || "•"}</b> {x.s}{" "}
          <span className="note">
            ({labels[x.st] || fallback}
            {x.y ? ", " + x.y : ""}
            {x.doi ? (
              <>
                , <DoiLink doi={x.doi} />
              </>
            ) : null}
            )
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Interaction badges: what a combination does according to studies. */
export const IX_T: Record<string, [string, string]> = {
  Z: ["↑ posiluje účinek", "ix-z"],
  O: ["↓ snižuje účinek", "ix-o"],
  V: ["snižuje vstřebávání", "ix-v"],
  L: ["zlepšuje vstřebávání", "ix-l"],
  R: ["riziko", "ix-r"],
  N: ["bez významné interakce", "ix-n"],
};
/** Short explanation shown after tapping an interaction label. */
const IX_EXPLAIN: Record<string, string> = {
  "↑ posiluje účinek":
    "Bylina působí podobně jako lék, nebo zpomalí jeho odbourávání. Účinek léku je pak silnější, než má být – třeba větší sklon ke krvácení nebo příliš nízký tlak či cukr.",
  "↓ snižuje účinek":
    "Bylina urychlí odbourávání léku v játrech nebo působí proti němu. Lék pak nemusí fungovat – třeba antikoncepce nebo léky na ředění krve.",
  riziko:
    "Kombinace může přímo uškodit, třeba prudce zvýšit tlak nebo vyvolat serotoninový syndrom. Nekombinujte.",
  "snižuje vstřebávání":
    "Látky se ve střevě navážou na sebe a do krve se dostane méně. Většinou pomůže odstup 2–4 hodiny.",
  "zlepšuje vstřebávání": "Kombinace pomáhá, aby se do těla dostalo víc účinné látky.",
  "bez významné interakce": "Studie nenašly, že by se bylina a lék výrazně ovlivňovaly.",
  doporučení: "Praktická rada, jak bylinu nebo lék užívat.",
};

/** Interaction label that explains itself when tapped. */
export function IxBadge({ label, cls }: { label: string; cls: string }) {
  const [open, setOpen] = useState(false);
  const ex = IX_EXPLAIN[label];
  return (
    <>
      <button
        type="button"
        className={`ix-badge ${cls}${ex ? " ix-tap" : ""}`}
        aria-expanded={ex ? open : undefined}
        onClick={(e) => {
          e.stopPropagation();
          if (ex) setOpen((v) => !v);
        }}
      >
        {label}
        {ex ? " ⓘ" : ""}
      </button>
      {open && ex ? (
        <span className="ix-explain">
          {ex} Než začnete bylinu užívat s léky, poraďte se s lékárníkem nebo lékařem.
        </span>
      ) : null}
    </>
  );
}

const IX_ST: Record<string, string> = {
  clinical_trial: "studie na lidech",
  meta_analysis: "přehledová studie",
  systematic_review: "přehledová studie",
  observational: "pozorování lidí",
  case_report: "popsaný případ",
  review: "přehled",
  animal: "pokus na zvířatech",
  in_vitro: "laboratoř",
};

/** List of interaction findings; showSp adds the herb names (general overview). */
export function IxList({ items, showSp }: { items: IxItem[]; showSp?: boolean }) {
  return (
    <ul className="ix-list">
      {items.map((x, i) => {
        const t = IX_T[x.t];
        const names = showSp ? (x.sp || []).map((k) => SP[k]?.cz).filter(Boolean) : [];
        return (
          <li key={i}>
            {t ? <IxBadge label={t[0]} cls={t[1]} /> : null}
            {x.p ? <b className="ix-p">{cap1(drugLabel(x.p))}</b> : null}
            {names.length ? <span className="note"> · {names.join(", ")}</span> : null}
            <div>{x.s}</div>
            <span className="note">
              ({IX_ST[x.st] || "studie"}
              {x.y ? ", " + x.y : ""}
              {x.doi ? (
                <>
                  , <DoiLink doi={x.doi} />
                </>
              ) : null}
              )
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** One herb warning; medicine clashes name the medicine, profile hits say "Pro vás nevhodné". */
export function WarnAlert({ w, plain }: { w: Warn; plain?: boolean }) {
  if (w.hit)
    return (
      <div className={`alert ${w.meds?.length ? "ix-warn" : "crit"}`}>
        {w.meds?.length ? "⚠️ " : null}
        <b>
          {w.meds?.length
            ? `Možný střet s lékem ${w.meds.join(", ")}:`
            : plain
              ? "Týká se vás:"
              : "Pro vás nevhodné:"}
        </b>{" "}
        {w.t}
        {w.meds?.length ? " Poraďte se s lékárníkem nebo lékařem." : ""}
      </div>
    );
  return (
    <div className="warn-soft">
      {w.soft ? <b>Užíváte léky: </b> : plain ? null : <b>Pozor: </b>}
      {w.t}
    </div>
  );
}

/** "Jak používat" panel: forms as icons plus how, when and how often – visually set apart in the advisor. */
export function HowToUse({ s, u, noForms }: { s: Species; u: Use; noForms?: boolean }) {
  const n = D.sukl?.sp[s.k]?.length ?? 0;
  return (
    <div className="howuse">
      <div className="howuse-top">
        <div className="howuse-h">Doporučené podání:</div>
        {!noForms && s.formy && s.formy.length ? (
          <div className="howuse-forms" aria-label="Možné formy">
            {s.formy.slice(0, 5).map((f) => (
              <span key={f} className="hu-form">
                <span aria-hidden="true">{FICON[f] || "•"}</span> {D.forms[f]?.[0]}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <dl className="howuse-dl">
        <dt>Forma užití</dt>
        <dd>{u[0]}</dd>
        {u[1] || u[2] ? (
          <>
            <dt>Kdy a jak často</dt>
            <dd>{whenHowOften(u)}</dd>
          </>
        ) : null}
      </dl>
      {noForms ? null : <PharmacyBadge k={s.k} />}
    </div>
  );
}

const VYDEJ: Record<string, string> = {
  F: "bez receptu",
  V: "bez receptu s omezením",
  R: "na recept",
};

/** Round tick toggle used by "Mám doma" and "Chci koupit" (empty circle → green circle with a tick). */
function TickToggle({
  on,
  label,
  title,
  sm,
  onToggle,
}: {
  on: boolean;
  label: string;
  title: string;
  sm?: boolean | undefined;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className={`tick-btn${on ? " on" : ""}${sm ? " sm" : ""}`}
      aria-pressed={on}
      title={title}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
    >
      <span className="tick" aria-hidden="true">
        {on ? "✓" : ""}
      </span>
      {label}
    </button>
  );
}

/** "Mám doma" toggle (browser list, works signed out); the list is shown in Zahrádka and the profile. */
type Note = (n: InlineNote) => void;
/** Short confirmation shown right under the buttons, with a link to the list. */
export type InlineNote = { t: string; hash?: string; warn?: boolean };

export function DomaButton({
  k,
  sm,
  onNote,
}: {
  k: string;
  sm?: boolean | undefined;
  onNote?: Note | undefined;
}) {
  const { doma, toggleDoma, prof } = useApp();
  const on = doma.includes(k);
  return (
    <TickToggle
      on={on}
      sm={sm}
      label="Mám doma"
      title={on ? "Odebrat ze seznamu Mám doma" : "Přidat do seznamu Mám doma"}
      onToggle={() => {
        toggleDoma(k);
        const warned = !on && warnOnPick(k, prof);
        if (!warned)
          (onNote ?? ((n: InlineNote) => showToast({ t: n.t })))(
            on
              ? { t: "Odebráno ze seznamu Mám doma." }
              : {
                  t: "✓ Přidáno do Mám doma (Moje zdraví).",
                  hash: "doma",
                },
          );
      }}
    />
  );
}

/** When a herb is picked (Mám doma, heart) and it clashes with Moje zdraví, say so in a banner. */
export function warnOnPick(k: string, prof: ReadonlySet<string>): boolean {
  const r = riskOf(k, prof);
  if (!r) return false;
  showToast({
    t: `${r.sev == "r" ? "🔴 Nekombinovat" : "🟡 Opatrně"}${r.why ? " (" + r.why + ")" : ""}: ${r.t}`,
    // on the herb's own page the link would lead nowhere new
    ...(window.location.href.includes(slug(k)) ? {} : { to: "/atlas/" + slug(k), link: "Detail" }),
    warn: true,
  });
  return true;
}

/** "Sdílet" (small icon): copies a picture card of the herb, like Ctrl+C; falls back to the
 * phone's share sheet with the picture, then to copying the link. */
export function ShareButton({
  k,
  title,
  text,
  onNote,
}: {
  k?: string | undefined;
  title: string;
  text?: string | undefined;
  onNote?: Note | undefined;
}) {
  const say = (t: string) => (onNote ? onNote({ t }) : showToast({ t }));
  const share = async () => {
    const url = window.location.href;
    if (k) {
      const blob = herbCard(k);
      try {
        if (typeof ClipboardItem != "undefined" && navigator.clipboard?.write) {
          // the promise keeps the click as the user gesture (Safari)
          await navigator.clipboard.write([
            new ClipboardItem({
              "image/png": blob.then((b) => b ?? Promise.reject(new Error("no image"))),
            }),
          ]);
          say("✓ Bylina je zkopírovaná jako obrázek – vložte ji, kam potřebujete.");
          return;
        }
      } catch {
        /* no image clipboard – try the share sheet */
      }
      try {
        const b = await blob;
        const file = b ? new File([b], `${k}.png`, { type: "image/png" }) : null;
        if (file && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title, text: text ?? title });
          return;
        }
      } catch {
        /* closed share sheet */
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      say("Odkaz na bylinu je zkopírovaný – vložte ho do zprávy.");
    } catch {
      /* no clipboard access */
    }
  };
  return (
    <button
      type="button"
      className="share-btn icon"
      onClick={(e) => {
        e.stopPropagation();
        void share();
      }}
      aria-label="Sdílet"
      title="Sdílet (zkopíruje obrázek byliny)"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

/** "Chci koupit" toggle – puts the herb on the shopping list shown in the profile. */
export function BuyButton({ k, sm }: { k: string; sm?: boolean | undefined }) {
  const { buys, toggleBuy } = useApp();
  if (k == "houby") return null;
  const on = buys.includes(k);
  return (
    <TickToggle
      on={on}
      sm={sm}
      label="Chci koupit"
      title={on ? "Odebrat ze seznamu Chci koupit" : "Přidat do seznamu Chci koupit"}
      onToggle={() => {
        toggleBuy(k);
        if (!on)
          showToast({
            t: "Přidáno do Chci koupit. Seznam najdete v Moje zdraví.",
            to: "/interakce",
            link: "Otevřít",
          });
      }}
    />
  );
}

/** Favourite heart: empty outline when not saved, filled red when saved. */
export function FavHeart({
  k,
  sm,
  onNote,
}: {
  k: string;
  sm?: boolean | undefined;
  onNote?: Note | undefined;
}) {
  const { favs, toggleFav, prof } = useApp();
  const [pop, setPop] = useState(false);
  if (k == "houby") return null;
  const on = favs.includes(k);
  return (
    <button
      type="button"
      className={`fav-btn${on ? " on" : ""}${sm ? " sm" : ""}${pop ? " pop" : ""}`}
      aria-pressed={on}
      aria-label={on ? "Odebrat z oblíbených" : "Přidat do oblíbených"}
      title={on ? "Odebrat z oblíbených" : "Přidat do oblíbených"}
      onAnimationEnd={() => setPop(false)}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFav(k);
        setPop(true);
        const warned = !on && warnOnPick(k, prof);
        if (warned) return;
        const n: InlineNote = on
          ? { t: "Odebráno z oblíbených." }
          : {
              t: "❤️ Přidáno do oblíbených (Moje zdraví).",
              hash: "oblibene",
            };
        if (onNote) onNote(n);
        else showToast(n.hash ? { t: n.t, to: "/interakce", link: "Otevřít" } : { t: n.t });
      }}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path
          d="M12 20.5s-7.5-4.6-9.5-9.2C1.2 8.1 3.2 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4l1 1.4 1-1.4c.7-1.2 2.2-2.4 4.3-2.4 3.5 0 5.5 3.6 4.2 6.8-2 4.6-9.5 9.2-9.5 9.2z"
          fill={on ? "#e0393e" : "none"}
          stroke={on ? "#e0393e" : "currentColor"}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

/** "Mám doma" toggle ("Chci koupit" was removed – only the heart and Mám doma stay). */
export function MineButtons({ k, sm }: { k: string; sm?: boolean }) {
  return (
    <span className="mine-btns">
      <DomaButton k={k} sm={sm} />
    </span>
  );
}

/** Everywhere the same row: Mám doma · heart · (share). The confirmation is a short floating
 * banner at the bottom of the screen – nothing is added to the card. */
export function MineRow({
  k,
  sm,
  share,
  compact,
}: {
  k: string;
  sm?: boolean | undefined;
  share?: { title: string; text?: string } | undefined;
  /** small, all the same height – under the photo in the herb detail */
  compact?: boolean | undefined;
}) {
  if (k == "houby") return null;
  const note = (n: InlineNote) =>
    showToast(n.hash ? { t: n.t, to: "/interakce", link: "Otevřít" } : { t: n.t });
  return (
    <div className={`mine-row${compact ? " compact" : ""}`}>
      <DomaButton k={k} sm={sm || compact} onNote={note} />
      <FavHeart k={k} sm={sm || compact} onNote={note} />
      {share ? <ShareButton k={k} title={share.title} text={share.text} onNote={note} /> : null}
    </div>
  );
}

/** Bottom banner for short confirmations; listens to showToast(). */
export function Toast() {
  const [m, setM] = useState<ToastMsg | null>(null);
  useEffect(() => {
    let tm: ReturnType<typeof setTimeout> | undefined;
    const off = onToast((x) => {
      setM(x);
      if (tm) clearTimeout(tm);
      tm = setTimeout(() => setM(null), x.warn ? 7000 : 3500);
    });
    return () => {
      off();
      if (tm) clearTimeout(tm);
    };
  }, []);
  if (!m) return null;
  return (
    <div className={`toast${m.warn ? " warn" : ""}`} role="status">
      <span>{m.t}</span>
      {m.to ? (
        <Link to={m.to as "/profil"} className="toast-a" onClick={() => setM(null)}>
          {m.link ?? "Otevřít"}
        </Link>
      ) : null}
    </div>
  );
}

/** Pharmacy badge: in which forms registered medicines (SÚKL) with the plant are sold. */
export function PharmacyBadge({ k }: { k: string }) {
  const t = pharmacyText(k);
  if (!t) return null;
  return (
    <SpeciesLink k={k} className="pharm-badge">
      💊 {t}
    </SpeciesLink>
  );
}

/** Registered medicines containing this plant (SÚKL open data), neutral list without ranking. */
export function SuklProducts({ k, bare }: { k: string; bare?: boolean }) {
  const list = D.sukl?.sp[k];
  if (!list || !list.length) return null;
  const single = list.filter((p) => !p.combo);
  const combo = list.filter((p) => p.combo);
  const row = (p: (typeof list)[number]) => (
    <div key={p.kod} className="row stack">
      <b>{p.n}</b> <span className="note">{p.dop}</span>
      <div className="note">
        {VYDEJ[p.v] ?? p.v}
        {p.combo ? ` · složení: ${p.latky.map((l) => l.toLowerCase()).join(", ")}` : ""}
      </div>
    </div>
  );
  return (
    <section className={bare ? undefined : "box"}>
      {bare ? null : <h3>Registrovaná léčiva v ČR</h3>}
      <p className="note">
        Přípravky s touto rostlinou, které schválil Státní ústav pro kontrolu léčiv. Seřazeno
        abecedně, nejde o doporučení konkrétní značky. Před užitím si přečtěte příbalový leták nebo
        se poraďte s lékárníkem.
      </p>
      {single.length ? (
        <>
          <h4 className="fgrp">Jen tato rostlina ({single.length})</h4>
          <div className="rows">{single.map(row)}</div>
        </>
      ) : null}
      {combo.length ? (
        <details>
          <summary>Směsi s dalšími rostlinami ({combo.length})</summary>
          <div className="rows">{combo.map(row)}</div>
        </details>
      ) : null}
      <p className="note">
        Zdroj: SÚKL, databáze léčivých přípravků (otevřená data), stav k{" "}
        {D.sukl!.stav.split("-").reverse().join(". ").replace(/^0/, "")}.
      </p>
    </section>
  );
}

/**
 * A wrapped row of chips in priority order, but with a later chip pulled up when it fits the space
 * left on a row; the chips then stretch so no row ends with an empty gap on the right.
 */
export function PackedChips({
  items,
  tail,
  className = "chips",
}: {
  items: { k: string; el: React.ReactNode }[];
  tail?: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const sig = items.map((i) => i.k).join("|");
  const [packed, setPacked] = useState<{ sig: string; order: string[] } | null>(null);
  const order = packed?.sig == sig ? packed.order : null;
  useEffect(() => {
    if (order) return;
    const el = ref.current;
    if (!el) return;
    const W = el.clientWidth;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 8;
    const w = [...el.children].slice(0, items.length).map((c) => (c as HTMLElement).offsetWidth);
    const used = new Set<number>();
    const out: number[] = [];
    for (let i = 0; i < items.length; i++) {
      if (used.has(i)) continue;
      used.add(i);
      out.push(i);
      let rem = W - w[i]!;
      for (let j = i + 1; j < items.length && j < i + 8; j++)
        if (!used.has(j) && w[j]! + gap <= rem) {
          used.add(j);
          out.push(j);
          rem -= w[j]! + gap;
        }
    }
    setPacked({ sig, order: out.map((i) => items[i]!.k) });
  }, [order, sig, items]);
  // the last row keeps its natural width (a lone chip must not stretch across the screen)
  useEffect(() => {
    const el = ref.current;
    if (!el || !order) return;
    const kids = [...el.children] as HTMLElement[];
    kids.forEach((c) => c.classList.remove("last-row"));
    const lastTop = Math.max(...kids.map((c) => c.offsetTop));
    kids.filter((c) => c.offsetTop == lastTop).forEach((c) => c.classList.add("last-row"));
  }, [order]);
  const byK = new Map(items.map((i) => [i.k, i.el]));
  const ks = order ?? items.map((i) => i.k);
  return (
    <div ref={ref} className={`${className}${order ? " fill" : ""}`}>
      {ks.map((k) => (
        <Fragment key={k}>{byK.get(k)}</Fragment>
      ))}
      {tail}
    </div>
  );
}

/** Scrolls so the element sits just under the sticky header (once per typing session). */
export function scrollFieldTop(el: HTMLElement | null) {
  if (!el || typeof window == "undefined") return;
  const head = document.querySelector<HTMLElement>(".site-header")?.offsetHeight ?? 0;
  const y = el.getBoundingClientRect().top - head - 8;
  if (Math.abs(y) > 24) window.scrollTo({ top: window.scrollY + y, behavior: "smooth" });
}

/** After a search: scrolls so the results under the field are in view (keyboard already hidden). */
export function scrollResults(el: HTMLElement | null) {
  if (!el || typeof window == "undefined") return;
  window.setTimeout(() => {
    const box = el.closest(".ask, form") ?? el;
    const head = document.querySelector<HTMLElement>(".site-header")?.offsetHeight ?? 0;
    const y = box.getBoundingClientRect().bottom - head - 8;
    if (y > 24) window.scrollTo({ top: window.scrollY + y, behavior: "smooth" });
  }, 180);
}

/** A text field with a ✕ on the right that clears it (shown only when there is text). */
export function XField({
  value,
  onClear,
  children,
  wide,
  noScroll,
  onSearch,
}: {
  value: string;
  onClear: () => void;
  children: React.ReactElement;
  wide?: boolean;
  /** keep the page where it is while typing */
  noScroll?: boolean;
  /** shows a "Vyhledat" button inside the field; hides the keyboard and scrolls to the results */
  onSearch?: () => unknown;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const moved = useRef(false);
  return (
    <span
      ref={ref}
      className={`xfield${wide ? " wide" : ""}${onSearch ? " has-go" : ""}`}
      onBlurCapture={() => (moved.current = false)}
      onInputCapture={() => {
        // while typing, move the field to the top so more suggestions fit above the keyboard
        if (!moved.current && !noScroll) scrollFieldTop(ref.current);
        moved.current = true;
      }}
    >
      {children}
      {value ? (
        <button
          type="button"
          className="clear-x"
          aria-label="Smazat text"
          onClick={() => {
            onClear();
            setTimeout(
              () => ref.current?.querySelector<HTMLElement>("input, textarea")?.focus(),
              0,
            );
          }}
        >
          ✕
        </button>
      ) : null}
      {onSearch ? (
        <button
          type="button"
          className="go-x"
          aria-label="Vyhledat"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            ref.current?.querySelector<HTMLElement>("input, textarea")?.blur();
            // returning true means the caller scrolls to its own results
            if (onSearch() !== true) scrollResults(ref.current);
          }}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <circle
              cx="10.5"
              cy="10.5"
              r="6.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
            />
            <path
              d="M15.5 15.5 21 21"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        </button>
      ) : null}
    </span>
  );
}
