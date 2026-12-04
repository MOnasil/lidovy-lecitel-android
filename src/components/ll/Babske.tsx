import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { D, SP, norm } from "@/lib/ll/data";
import { ABSORB, ABSV_CLS } from "@/lib/ll/absorb";
import {
  GUIDE_REST,
  RULE_T,
  groupSev,
  guideStudies,
  orderedGuide,
  relevant,
} from "@/lib/ll/ixguide";
import { photoUrl } from "@/lib/ll/photos";
import { useApp } from "@/lib/ll/store";
import { MojeLeky } from "./MojeLeky";
import { Sec } from "./DruhHead";
import { AbsList, IxBadge, IxList, IX_T, SpeciesLink, cap1 } from "./common";

const DETOX_LABELS: Record<string, string> = {
  clinical_trial: "studie na lidech",
  meta_analysis: "přehledová studie",
  systematic_review: "přehledová studie",
  observational: "pozorování lidí",
  case_report: "popsaný případ",
  human_other: "studie na lidech",
};

const IX_NOTE =
  "Studie naznačují tyto možné interakce. Laboratorní a zvířecí výsledky jsou jen orientační; při užívání léků se poraďte s lékárníkem.";

/** Extra absorption rules; `rel` moves a rule up (with a badge) for users it concerns. */
const ABS_RULES: { t: string; d: string; rel?: string[] }[] = [
  {
    rel: ["ds:zelezo", "dsd:zelezo", "anemie"],
    t: "Železo s vitaminem C, bez čaje a mléka",
    d: "Vitamin C (i z ovoce a zeleniny) vstřebání železa zlepšuje, čaj, káva a mléko ho snižují. Železo berte nalačno nebo s ovocem a čaj pijte aspoň hodinu od něj.",
  },
  {
    rel: [
      "ds:vit_d",
      "ds:vit_e",
      "ds:vit_k2",
      "ds:vit_a",
      "dsd:vit_d",
      "dsd:vit_e",
      "dsd:vit_k2",
      "dsd:vit_a",
    ],
    t: "Vitaminy D, E, K a A s jídlem",
    d: "Rozpouštějí se v tucích, proto se lépe vstřebají s jídlem, které obsahuje tuk (například k obědu).",
  },
  {
    rel: ["ds:horcik", "dsd:horcik", "krece"],
    t: "Hořčík: záleží na formě",
    d: "Studie naznačují, že citrát a další organické formy hořčíku se vstřebávají lépe než oxid hořečnatý.",
  },
  {
    t: "Léky na štítnou žlázu nalačno",
    d: "Levothyroxin berte ráno nalačno, 30–60 minut před snídaní a kávou. Vápník, železo a hořčík až s odstupem aspoň 4 hodin.",
    rel: ["stitna", "c:stitna"],
  },
  {
    t: "Vláknina a léky s odstupem",
    d: "Psyllium, lněné semínko a jiná vláknina mohou zpomalit vstřebání léků. Užívejte je aspoň 2 hodiny od léků.",
    rel: ["leky", "uz:plantago_ovata", "uz:linum_usitatissimum"],
  },
];

/** Absorption tips only for what the user takes or keeps at home; hidden when nothing applies. */
function AbsGeneral() {
  const { prof, doma, meds, medsOther } = useApp();
  const uz = [...prof].filter((f) => f.startsWith("uz:")).map((f) => f.slice(3));
  const mine = [...new Set([...uz, ...doma])].filter((k) => SP[k] && ABSORB[k]);
  const anyMed = meds.length > 0 || !!medsOther.trim();
  const rules = ABS_RULES.filter(
    (r) => !!r.rel && (relevant(r.rel, prof) || (r.rel.includes("leky") && anyMed)),
  );
  if (!mine.length && !rules.length) return null;
  return (
    <section className="box">
      <h2>Jak zlepšit vstřebávání</h2>
      <p className="note">Tipy podle studií pro léky, doplňky a byliny, které používáte.</p>
      {mine.length ? (
        <div className="use mine">
          <b>Vaše byliny</b>
          <ul className="ix-list">
            {mine.map((k) => {
              const a = ABSORB[k]!;
              return (
                <li key={k}>
                  <SpeciesLink k={k}>{SP[k]!.cz.split(" (")[0]}</SpeciesLink>{" "}
                  <span className={`absv absv-${ABSV_CLS[a.v]}`}>vstřebávání {a.v}</span>
                  <div>{a.k ?? a.s}</div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      {rules.map((g) => (
        <div key={g.t} className="use mine">
          <b>{g.t}</b>
          <p className="mt-1">{g.d}</p>
        </div>
      ))}
    </section>
  );
}

/** Has the user filled in anything that changes the advice (not just saved herbs)? */
function profFilled(prof: ReadonlySet<string>) {
  return [...prof].some((x) => !x.startsWith("fav:") && x != "dite");
}

function MineBadge() {
  return <span className="mine-badge">týká se vás</span>;
}

function ProfHint() {
  const { prof } = useApp();
  if (profFilled(prof)) return null;
  return (
    <p className="note">
      Nahoře jsou nejčastější případy. <Link to="/interakce">Vyplňte v Moje zdraví</Link> své léky a
      nemoci a to, co se vás týká, se seřadí nahoru.
    </p>
  );
}

/** How many "Co nekombinovat" groups are shown before "Zobrazit další". */
const IX_FIRST = 8;

function Interakce() {
  const { prof } = useApp();
  const [more, setMore] = useState(false);
  const [q, setQ] = useState("");
  const studies = useMemo(() => guideStudies(), []);
  const ordered = orderedGuide(prof);
  const nq = norm(q.trim());
  // search: keep groups whose title/example or any rule (incl. herb names) matches; matching groups open
  const ruleHit = (g: (typeof ordered)[number]["g"]) =>
    g.rules.filter((r) =>
      norm([r.co, r.proc, ...(r.sp ?? []).map((k) => SP[k]?.cz ?? "")].join(" ")).includes(nq),
    );
  const found = nq
    ? ordered
        .map((o) => {
          const head = norm(`${o.g.title} ${o.g.ex ?? ""}`).includes(nq);
          return { ...o, rules: head ? o.g.rules : ruleHit(o.g) };
        })
        .filter((o) => o.rules.length)
    : null;
  const groups =
    found ?? (more ? ordered : ordered.slice(0, IX_FIRST)).map((o) => ({ ...o, rules: o.g.rules }));
  const rest = GUIDE_REST.map((r) => ({
    ...r,
    it: studies["rest:" + r.g] ?? [],
    mine: relevant(r.rel, prof),
  }))
    .filter((r) => r.it.length)
    .sort((a, b) => Number(b.mine) - Number(a.mine));
  return (
    <section className="box" id="interakce">
      <h2>Co nekombinovat</h2>
      <input
        className="input ix-search"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Hledat lék, bylinu nebo jídlo…"
        aria-label="Hledat v Co nekombinovat"
      />
      <ProfHint />
      {found && !found.length ? <p className="note">Nic nenalezeno.</p> : null}
      {groups.map(({ g, mine, rules }) => {
        const st = studies[g.k] ?? [];
        const food = g.k == "jidlo" ? D.food : [];
        const sev = mine ? groupSev(g) : null;
        return (
          <details
            key={g.k + (nq ? ":q" : "")}
            open={nq ? true : undefined}
            className={`dtx ixg${mine ? " mine" : ""}${sev ? " sev-" + sev : ""}`}
          >
            <summary>
              <span aria-hidden="true">{g.icon}</span> <b>{g.title}</b>{" "}
              {mine ? (
                <span className={`mine-badge sev-${sev ?? "y"}`}>
                  {sev == "r" ? "🔴 týká se vás – závažné" : "🟡 týká se vás"}
                </span>
              ) : null}
              {g.ex ? <span className="note ixg-ex">např. {g.ex}</span> : null}
            </summary>
            {g.note ? <p className="note">{g.note}</p> : null}
            <ul className="ix-list">
              {rules.map((r) => {
                const t = RULE_T[r.t];
                const sp = (r.sp ?? []).filter((k) => SP[k]);
                return (
                  <li key={r.co}>
                    <IxBadge label={t[0]} cls={t[1]} />
                    <b className="ix-p">{r.co}</b>
                    <div>{r.proc}</div>
                    {sp.length ? (
                      <span className="note">
                        {sp.map((k, i) => (
                          <span key={k}>
                            {i ? ", " : ""}
                            <SpeciesLink k={k}>{SP[k]!.cz.split(" (")[0]}</SpeciesLink>
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </li>
                );
              })}
              {(nq ? food.filter((f) => norm(f.join(" ")).includes(nq)) : food).map((f) => (
                <li key={f[0]}>
                  <b className="ix-p">
                    {f[0]} × {f[1]}
                  </b>
                  <div>{f[2]}</div>
                </li>
              ))}
            </ul>
            {st.length ? (
              <details className="ixg-st">
                <summary>Co ukázaly studie ({st.length})</summary>
                <IxList items={st} showSp />
              </details>
            ) : null}
          </details>
        );
      })}
      {!more && !nq ? (
        <div className="more-row">
          <button type="button" className="btn ghost" onClick={() => setMore(true)}>
            Zobrazit další ({ordered.length - IX_FIRST + rest.length})
          </button>
        </div>
      ) : null}
      {more && rest.length ? <h3 className="mt-4">Další studie podle témat</h3> : null}
      {(more && !nq ? rest : []).map((r) => (
        <details key={r.g} className={`dtx${r.mine ? " mine" : ""}`}>
          <summary>
            {r.g} <span className="note">({r.it.length})</span> {r.mine ? <MineBadge /> : null}
          </summary>
          <IxList items={r.it} showSp />
        </details>
      ))}
      <p className="note mt-3">
        Léky, doplňky, byliny a jídlo, které se mohou navzájem ovlivňovat.
      </p>
      <p className="note">{IX_NOTE}</p>
      <p className="ix-legend">
        {Object.values(IX_T).map((t) => (
          <span key={t[1]} className={`ix-badge ${t[1]}`}>
            {t[0]}
          </span>
        ))}
      </p>
    </section>
  );
}

/** Most asked-about detox topics first; `rel` lifts a topic for users it concerns. */
const DETOX_ORDER = [
  "alkohol a kocovina",
  "diety a půsty",
  "ledviny a pitný režim",
  "vitaminy a minerály",
  "jaterní enzymy",
  "glutathion a NAC",
  "pocení a sauna",
  "jíly, zeolit, aktivní uhlí",
  "čaje a koření",
  "těžké kovy",
];
const DETOX_REL: Record<string, string[]> = {
  "alkohol a kocovina": ["kocovina"],
  Kocovina: ["kocovina"],
  "vitaminy a minerály": ["ds:vit_c", "ds:vit_d", "ds:vit_b", "ds:zinek", "ds:selen", "ds:horcik"],
  "ledviny a pitný režim": ["ledviny"],
  "jaterní enzymy": ["jatra"],
  "glutathion a NAC": ["jatra"],
  "těžké kovy": ["tehot"],
  "Ledviny a střevo": ["ledviny"],
  Olovo: ["tehot"],
};
const DETOXG_ORDER = [
  "Tělo se čistí samo",
  "Pozor na „detoxikační“ přípravky",
  "Kocovina",
  "Nejvíc pomůže nepřijímat",
];

/** First four items, the rest behind "Zobrazit další". */
function FirstFour<T>({ items, render }: { items: T[]; render: (t: T) => React.ReactNode }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, 4);
  return (
    <>
      {shown.map(render)}
      {items.length > shown.length ? (
        <div className="more-row">
          <button type="button" className="chip sm" onClick={() => setAll(true)}>
            Zobrazit další ({items.length - shown.length})
          </button>
        </div>
      ) : null}
    </>
  );
}

function Detox() {
  const { prof } = useApp();
  if (!D.detox.length && !D.detoxg.length) return null;
  const rank = (list: string[], x: string) => {
    const i = list.indexOf(x);
    return i < 0 ? 99 : i;
  };
  const mineOf = (x: string) => !!DETOX_REL[x] && relevant(DETOX_REL[x]!, prof);
  const byMine = <T,>(a: T[], key: (t: T) => string, order: string[]) =>
    [...a].sort(
      (x, y) =>
        Number(mineOf(key(y))) - Number(mineOf(key(x))) ||
        rank(order, key(x)) - rank(order, key(y)),
    );
  // only topics that concern the user's medicines, conditions and supplements
  const general = byMine(D.detoxg, (g) => g[0], DETOXG_ORDER).filter((g) => mineOf(g[0]));
  const G = byMine(D.detox, (g) => g.g, DETOX_ORDER).filter((g) => mineOf(g.g));
  if (!general.length && !G.length) return null;
  return (
    <section className="box" id="detox">
      <h2>Detoxikace organismu podle studií</h2>
      <p className="note">
        Co naznačují studie o vylučování škodlivin z těla – a co naopak nefunguje nebo škodí.
      </p>
      <FirstFour
        items={general}
        render={(g) => (
          <div key={g[0]} className={`use${mineOf(g[0]) ? " mine" : ""}`}>
            <b>{g[0]}</b> {mineOf(g[0]) ? <MineBadge /> : null}
            <p className="mt-1">{g[1]}</p>
          </div>
        )}
      />
      {G.length ? <h3 className="mt-4">Jednotlivé studie</h3> : null}
      <p className="note">✓ příznivý výsledek · ≈ smíšený · ✗ bez účinku · ! riziko</p>
      {G.map((g) => (
        <details key={g.g} className={`dtx${mineOf(g.g) ? " mine" : ""}`}>
          <summary>
            {cap1(g.g)} <span className="note">({g.it.length})</span>{" "}
            {mineOf(g.g) ? <MineBadge /> : null}
          </summary>
          <AbsList items={g.it} labels={DETOX_LABELS} fallback="studie" />
        </details>
      ))}
    </section>
  );
}

function Avoid({ q, bare }: { q: string; bare?: boolean }) {
  const av = D.avoid.filter((a) => !q || norm(a.cz + " " + a.lat).includes(q));
  if (!av.length) return null;
  return (
    <section className={bare ? undefined : "box"}>
      {bare ? null : <h2>Byliny, kterým se raději vyhněte</h2>}
      <p className="note">
        Tradičně se používaly, ale podle databáze LiverTox (NIH) mohou poškodit játra.
      </p>
      {av.map((a) => (
        <div key={a.lat} className={`alert ${a.u == "nebezpecne" ? "crit" : "warn"}`}>
          <b>{cap1(a.cz)}</b> <i>({a.lat})</i>: {a.s} {a.d}{" "}
          <a href={a.url} target="_blank" rel="noopener">
            zdroj
          </a>
        </div>
      ))}
    </section>
  );
}

function Jedovate({ q, bare }: { q: string; bare?: boolean }) {
  const jl = D.jed.filter((j) => !q || norm(j.cz + " " + j.lat + " " + j.why).includes(q));
  if (!jl.length) return null;
  return (
    <section className={bare ? undefined : "box"}>
      {bare ? null : <h2>Jedovaté rostliny – poznejte je</h2>}
      <p className="note">
        Tyto rostliny rostou i u nás a snadno se zamění s léčivkami. Nesbírejte nic, co bezpečně
        nepoznáte.
      </p>
      <div className="tiles">
        {jl.map((j) => {
          const p = D.ph[j.k];
          const t = photoUrl(j.k, "t");
          return (
            <div key={j.k} className="tile">
              {p && t ? (
                <img
                  data-zoom={photoUrl(j.k, "1") ?? t}
                  src={t}
                  alt={j.cz}
                  loading="lazy"
                  width={480}
                  height={360}
                />
              ) : null}
              <div className="tx">
                <h3>☠ {j.cz}</h3>
                <div className="lat">{j.lat}</div>
                <p className="why">{j.why}</p>
                {p && p[0] ? (
                  <div className="note credit">
                    Foto: {p[0].a},{" "}
                    <a href={p[0].p} target="_blank" rel="noopener">
                      {p[0].l || "licence"}
                    </a>
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Safety and general sections shown in the Atlas (the Babské rady tab was removed). */
export function AtlasExtras() {
  return (
    <>
      <Sec icon="⚠️" title="Byliny, kterým se raději vyhněte">
        <Avoid q="" bare />
      </Sec>
      <Sec icon="☠️" title="Jedovaté rostliny – poznejte je">
        <Jedovate q="" bare />
      </Sec>
    </>
  );
}

/** Top of "Interakce": the user's medicines and conditions, each with what not to combine. */
/** "Interakce" tab: the user's own overview, then what not to combine, absorption, detox. */
export function InterakcePage() {
  return (
    <>
      <MojeLeky />
      <Interakce />
      <Detox />
      <AbsGeneral />
    </>
  );
}
