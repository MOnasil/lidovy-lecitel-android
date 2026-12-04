import { additive } from "@/lib/ll/aditivni";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { scrollToAnchor, takePendingAnchor } from "@/lib/ll/jump";
import { CONDS, D, FLAGS, LIFE, SP, norm } from "@/lib/ll/data";
import { MED } from "@/lib/ll/meds";
import { isKnownPlain, searchMedsAll, searchSuklPlain } from "@/lib/ll/medsSukl";
import { GUIDE, RULE_T } from "@/lib/ll/ixguide";
import { photoUrl } from "@/lib/ll/photos";
import { riskOf, risksByItem, type Risk } from "@/lib/ll/risks";
import { useApp } from "@/lib/ll/store";
import { DS, DSD, SUPP, SUPP_LABEL, searchSupps, suppHits } from "@/lib/ll/supps";
import { treatsMed, treatsName } from "@/lib/ll/treats";
import { IxBadge, SpeciesLink, XField } from "./common";
import { nameOnly, ownMeds, Oblibene } from "./Profil";
import { SouhlasZdravi } from "./MojeUdaje";

/** Profile flags for herbs taken regularly and for medicines kept at home. */
export const UZ = "uz:";
export const DM = "dm:";
export const DMO = "dmo:";

export function RiskTiles({ list, first = 8 }: { list: Risk[]; first?: number }) {
  const [all, setAll] = useState(false);
  const [why, setWhy] = useState<string | null>(null);
  const shown = all ? list : list.slice(0, first);
  const open = why ? list.find((r) => r.k == why) : null;
  return (
    <>
      <div className="rtiles">
        {shown.map((r) => (
          <div key={r.k} className={`rtile sev-${r.sev}`}>
            <SpeciesLink k={r.k} className="rtile-l">
              {photoUrl(r.k, "t") ? (
                <img src={photoUrl(r.k, "t")!} alt="" loading="lazy" />
              ) : (
                <span className="rtile-ph" aria-hidden="true">
                  🌿
                </span>
              )}
              <b>{SP[r.k]!.cz.split(" (")[0]}</b>
            </SpeciesLink>
            <button
              type="button"
              className={`rtile-b sev-${r.sev}`}
              aria-expanded={why == r.k}
              onClick={() => setWhy(why == r.k ? null : r.k)}
            >
              {r.sev == "r" ? "nekombinovat" : "opatrně"} ⓘ
            </button>
          </div>
        ))}
      </div>
      {open ? (
        <p className={`ix-explain rt-why sev-${open.sev}`}>
          <b>{SP[open.k]!.cz.split(" (")[0]}</b>
          {open.why ? ` (${open.why})` : ""}: {open.t}
        </p>
      ) : null}
      {list.length > shown.length ? (
        <div className="more-row">
          <button type="button" className="chip sm" onClick={() => setAll(true)}>
            Zobrazit další ({list.length - shown.length})
          </button>
        </div>
      ) : null}
    </>
  );
}

const cap = (n: string) => (n ? n[0]!.toUpperCase() + n.slice(1).toLowerCase() : n);
const short = (n: string) => n.split(" (")[0]!;

/** Food, drink and supplement rules for one medicine (from the interaction guide). */
function medRules(k: string) {
  return GUIDE.filter((g) => g.rel.includes(k))
    .flatMap((g) => g.rules)
    .filter((r) => !r.sp?.length);
}

function RuleList({ k }: { k: string }) {
  const rules = medRules(k);
  if (!rules.length) return null;
  return (
    <>
      <h4 className="fgrp">Jídlo, pití a doplňky</h4>
      <ul className="ix-list">
        {rules.map((r) => (
          <li key={r.co}>
            <IxBadge label={RULE_T[r.t][0]} cls={RULE_T[r.t][1]} />
            <b className="ix-p">{r.co}</b>
            <div>{r.proc}</div>
          </li>
        ))}
      </ul>
    </>
  );
}

type Row = {
  id: string;
  ic: string;
  n: string;
  sub: string;
  /** null = unknown medicine, [] = no known clash */
  list: Risk[] | null;
  extra?: React.ReactNode;
  /** short status shown instead of "podrobnosti" */
  tag?: React.ReactNode;
  drop: () => void;
};

const plural = (n: number) => (n == 1 ? "bylina" : n < 5 ? "byliny" : "bylin");

/** A table whose rows open the herbs (and rules) that concern them. */
function Tabulka({ rows, empty }: { rows: Row[]; empty: string }) {
  const [open, setOpen] = useState<string | null>(null);
  if (!rows.length) return <p className="note">{empty}</p>;
  const label = (r: Row) => {
    if (r.list == null) return <span className="note">Lék jsem nedohledal v databázi SÚKL</span>;
    if (!r.list.length && r.tag) return r.tag;
    if (!r.list.length)
      return r.extra ? (
        <span className="mt-cnt sev-n">podrobnosti ▾</span>
      ) : (
        <span className="note">známé střety nemáme</span>
      );
    const red = r.list.some((x) => x.sev == "r");
    return (
      <span className={`mt-cnt sev-${red ? "r" : "y"}`}>
        {red ? "🔴" : "🟡"} {r.list.length} {plural(r.list.length)} ▾
      </span>
    );
  };
  return (
    <div className="mtab" role="table">
      {rows.map((r) => {
        const can = !!r.list?.length || !!r.extra;
        return (
          <Fragment key={r.id}>
            <div className={`mt-row${open == r.id ? " on" : ""}`} role="row">
              <button
                type="button"
                className="mt-main"
                aria-expanded={open == r.id}
                disabled={!can}
                onClick={() => setOpen(open == r.id ? null : r.id)}
              >
                <span className="mt-n">
                  <span>
                    <span aria-hidden="true">{r.ic}</span> {r.n}
                  </span>
                  <small>{r.sub}</small>
                </span>
                {label(r)}
              </button>
              <button
                type="button"
                className="x-btn"
                aria-label={`Odebrat ${r.n}`}
                onClick={() => {
                  r.drop();
                  if (open == r.id) setOpen(null);
                }}
              >
                ✕
              </button>
            </div>
            {open == r.id && can ? (
              <div className="mt-tiles">
                {r.list?.length ? <RiskTiles list={r.list} /> : null}
                {r.extra}
              </div>
            ) : null}
          </Fragment>
        );
      })}
    </div>
  );
}

type AddMode = "uzivam" | "doma";

/** Search for one section: medicines + herbs, or illnesses; stays open after each pick. */
function Pridat({ mode, onClose }: { mode: AddMode; onClose: () => void }) {
  const { prof, toggleProf, meds, setMeds, medsOther, saveMedsOther, doma, toggleDoma } = useApp();
  const [q, setQ] = useState("");
  const inp = useRef<HTMLInputElement>(null);
  const nq = norm(q.trim());
  const own = ownMeds(medsOther);
  // after a pick: clear the field, hide suggestions and the phone keyboard
  const done = () => {
    setQ("");
    inp.current?.blur();
    onClose();
  };
  const conds = [
    ...FLAGS.map(([k, n]) => ({ k, n, kw: "" })),
    ...CONDS.map((c) => ({ k: c.k, n: c.n, kw: c.kw })),
  ].filter((c) => c.k != "leky" && !LIFE.includes(c.k));
  const condHits =
    mode == "uzivam" && nq.length >= 2
      ? conds.filter((c) => norm(c.n + " " + c.kw).includes(nq)).slice(0, 5)
      : [];
  const medHits = nq.length >= 2 ? searchMedsAll(q).slice(0, 8) : [];
  const plain = searchSuklPlain(q);
  const suppHitsQ = searchSupps(q);
  const sp = mode == "uzivam" ? DS : DSD;
  const herbHits =
    nq.length >= 2
      ? D.species
          .filter(
            (s) =>
              s.k != "houby" &&
              norm(s.cz + " " + s.lat + " " + (s.ln ?? []).join(" ")).includes(nq),
          )
          .slice(0, 6)
      : [];
  const fake = nameOnly(q);
  const medOn = (k: string) => (mode == "uzivam" ? meds.includes(k) : prof.has(DM + k));
  const medToggle = (k: string) => {
    if (mode == "uzivam") setMeds(meds.includes(k) ? meds.filter((m) => m != k) : [...meds, k]);
    else toggleProf(DM + k, !prof.has(DM + k));
    done();
  };
  const plainOn = (n: string) =>
    mode == "uzivam" ? own.some((x) => norm(x) == norm(n)) : prof.has(DMO + cap(n));
  const plainAdd = (n: string) => {
    const v = cap(n).slice(0, 60);
    if (mode == "uzivam") {
      if (!own.some((x) => norm(x) == norm(v))) saveMedsOther([...own, v].join("\n"));
    } else toggleProf(DMO + v, true);
    done();
  };
  const herbOn = (k: string) => (mode == "uzivam" ? prof.has(UZ + k) : doma.includes(k));
  const herbToggle = (k: string) => {
    if (mode == "uzivam") toggleProf(UZ + k, !prof.has(UZ + k));
    else toggleDoma(k);
    done();
  };
  const ownAdd = () => {
    const v = q.trim().slice(0, 60);
    if (!v) return;
    if (mode == "uzivam") {
      if (!own.some((x) => norm(x) == norm(v))) saveMedsOther([...own, v].join("\n"));
    } else toggleProf(DMO + v, true);
    done();
  };
  const anyHit =
    condHits.length + medHits.length + plain.length + herbHits.length + suppHitsQ.length > 0;
  return (
    <div className="pridat">
      <div className="ask">
        <XField value={q} onClear={() => setQ("")} onSearch={() => {}}>
          <input
            ref={inp}
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={
              mode == "uzivam"
                ? "Lék, nemoc, vitamín nebo bylina, např. Euthyrox, astma"
                : "Lék, vitamín nebo bylina, např. Paralen, hořčík"
            }
            aria-label="Hledat lék, nemoc, doplněk nebo bylinu"
          />
        </XField>
      </div>
      {nq ? (
        <div className="zl-hits">
          {condHits.map((c) => (
            <button
              key={c.k}
              type="button"
              className="zl-hit"
              aria-pressed={prof.has(c.k)}
              onClick={() => (toggleProf(c.k, !prof.has(c.k)), done())}
            >
              🩺 {c.n} <span className="zl-add">{prof.has(c.k) ? "✓ přidáno" : "➕ přidat"}</span>
            </button>
          ))}
          {medHits.map(({ m, via }) => (
            <button
              key={m.k}
              type="button"
              className="zl-hit"
              aria-pressed={medOn(m.k)}
              onClick={() => medToggle(m.k)}
            >
              💊 {m.n}
              {via.length ? <span className="note"> – {via.slice(0, 3).join(", ")}</span> : null}
              <span className="zl-add">{medOn(m.k) ? "✓ přidáno" : "➕ přidat"}</span>
            </button>
          ))}
          {plain.map((n) => (
            <button
              key={n}
              type="button"
              className="zl-hit"
              aria-pressed={plainOn(n)}
              onClick={() => plainAdd(n)}
            >
              💊 {cap(n)}
              <span className="zl-add">{plainOn(n) ? "✓ přidáno" : "➕ přidat"}</span>
            </button>
          ))}
          {suppHitsQ.map((x) => (
            <button
              key={x.k}
              type="button"
              className="zl-hit"
              aria-pressed={prof.has(sp + x.k)}
              onClick={() => (toggleProf(sp + x.k, !prof.has(sp + x.k)), done())}
            >
              💊 {x.n} <span className="note"> – doplněk stravy</span>
              <span className="zl-add">{prof.has(sp + x.k) ? "✓ přidáno" : "➕ přidat"}</span>
            </button>
          ))}
          {herbHits.map((s) => (
            <button
              key={s.k}
              type="button"
              className="zl-hit"
              aria-pressed={herbOn(s.k)}
              onClick={() => herbToggle(s.k)}
            >
              🌿 {s.cz}
              <span className="zl-add">{herbOn(s.k) ? "✓ přidáno" : "➕ přidat"}</span>
            </button>
          ))}
          {fake.map((f) => (
            <div key={f.name} className="alert ix-warn">
              ⚠️ <b>{f.name}</b> má v názvu „{f.herb.toLowerCase()}“, ale podle registrace tuto
              rostlinu neobsahuje.
            </div>
          ))}
          {q.trim().length >= 3 && !anyHit ? (
            <>
              <p className="note">Lék jsem nedohledal v databázi SÚKL.</p>
              <button type="button" className="zl-hit zl-own" onClick={ownAdd}>
                ➕ Přesto přidat „{q.trim().slice(0, 60)}“
              </button>
            </>
          ) : null}
        </div>
      ) : null}
      <button type="button" className="linkish pridat-done" onClick={onClose}>
        Hotovo
      </button>
    </div>
  );
}

function Sekce({
  title,
  add,
  mode,
  id,
  children,
}: {
  title: string;
  add: string;
  mode: AddMode;
  id?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="box" id={id}>
      <h2>{title}</h2>
      {children}
      {/* "Přidat" sits under the last item, left, the same size as an item */}
      {open ? (
        <Pridat mode={mode} onClose={() => setOpen(false)} />
      ) : (
        <button type="button" className="mt-add" onClick={() => setOpen(true)}>
          <span className="mt-plus" aria-hidden="true">
            +
          </span>{" "}
          {add}
        </button>
      )}
    </section>
  );
}

/** Groups of "Léky, nemoci, doplňky" for the filter tabs (by row id prefix). */
const GRP: [string, string, (id: string) => boolean][] = [
  ["vse", "Vše", () => true],
  ["nem", "Nemoci", (id) => id.startsWith("c:")],
  ["lek", "Léky", (id) => id.startsWith("m:") || id.startsWith("o:")],
  ["dop", "Doplňky a byliny", (id) => !/^(c|m|o):/.test(id)],
];

/** Tabulka with Vše / Nemoci / Léky / Doplňky a byliny tabs (tabs only when there is a mix). */
function TabulkaGrp({ rows, empty }: { rows: Row[]; empty: string }) {
  const [g, setG] = useState("vse");
  const used = GRP.filter(([k, , f]) => k != "vse" && rows.some((r) => f(r.id)));
  const cur = GRP.find((x) => x[0] == g && (g == "vse" || used.includes(x))) ?? GRP[0]!;
  return (
    <>
      {used.length > 1 ? (
        <div className="chips grp-tabs" role="tablist">
          {[GRP[0]!, ...used].map(([k, n, f]) => (
            <button
              key={k}
              type="button"
              role="tab"
              className="chip sm"
              aria-selected={cur[0] == k}
              aria-pressed={cur[0] == k}
              onClick={() => setG(k)}
            >
              {n} ({rows.filter((r) => f(r.id)).length})
            </button>
          ))}
        </div>
      ) : null}
      <Tabulka rows={rows.filter((r) => cur[2](r.id))} empty={empty} />
    </>
  );
}

/** Supplement rows: what each one does with the user's medicines, conditions, herbs and the rest. */
function suppRows(
  prefix: string,
  ctx: { meds: string[]; prof: ReadonlySet<string>; herbs: string[]; supps: string[] },
  sub: string,
  drop: (f: string) => void,
): Row[] {
  const name = (w: string) =>
    w.startsWith("s:")
      ? (SUPP[w.slice(2)]?.n ?? w)
      : MED[w]
        ? short(MED[w]!.n)
        : SP[w]
          ? short(SP[w]!.cz)
          : short(FLAGS.find((f) => f[0] == w)?.[1] ?? w);
  return [...ctx.prof]
    .filter((f) => f.startsWith(prefix) && SUPP[f.slice(prefix.length)])
    .map((f) => {
      const k = f.slice(prefix.length);
      const hits = suppHits(k, ctx, name);
      const top = hits[0];
      return {
        tag: top ? (
          <span className={`mt-cnt ${SUPP_LABEL[top.sev][1]}`}>
            {SUPP_LABEL[top.sev][0]}
            {hits.length > 1 ? ` +${hits.length - 1}` : ""} ▾
          </span>
        ) : undefined,
        id: f,
        ic: "💊",
        n: SUPP[k]!.n,
        sub,
        list: [] as Risk[],
        extra: hits.length ? (
          <ul className="ix-list">
            {hits.map((h) => (
              <li key={h.t}>
                <IxBadge label={SUPP_LABEL[h.sev][0]} cls={SUPP_LABEL[h.sev][1]} />
                <b className="ix-p">{h.with}</b>
                <div>{h.t}</div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="note">S vašimi léky, nemocemi a bylinami jsme střet nenašli.</p>
        ),
        drop: () => drop(f),
      };
    });
}

const herbTag = (k: string, prof: ReadonlySet<string>) => {
  const r = riskOf(k, prof);
  return r ? (
    <span className={`mt-cnt sev-${r.sev}`}>
      {r.sev == "r" ? "🔴 nekombinovat" : "🟡 opatrně"} ▾
    </span>
  ) : undefined;
};

const herbExtra = (k: string, prof: ReadonlySet<string>) => {
  const r = riskOf(k, prof);
  return r ? (
    <p className={`alert ${r.sev == "r" ? "crit" : "ix-warn"}`}>
      {r.sev == "r" ? "🔴" : "🟡"} {r.why ? <b>{r.why}: </b> : null}
      {r.t}
    </p>
  ) : (
    <p className="note">
      S vašimi léky a nemocemi jsme u ní střet nenašli.{" "}
      <SpeciesLink k={k}>Detail byliny ›</SpeciesLink>
    </p>
  );
};

/** "Moje zdraví": complaints, medicines, illnesses, supplements and herbs I use, and what I keep at home. */

/** "Další údaje": life situations (pregnancy, operation, driving…) that change which herbs suit. */
function DalsiUdaje() {
  const { prof, toggleProf } = useApp();
  const states: [string, string][] = [
    ...FLAGS.filter(([k]) => LIFE.includes(k)),
    ...CONDS.filter((c) => LIFE.includes(c.k)).map((c) => [c.k, c.n] as [string, string]),
  ].sort((a, b) => LIFE.indexOf(a[0]) - LIFE.indexOf(b[0]));
  // about two rows on a phone are visible, the rest is folded away
  const first = states.slice(0, 6);
  const rest = states.slice(6);
  const chip = (k: string, n: string) => (
    <button
      key={k}
      type="button"
      className="chip sm"
      aria-pressed={prof.has(k)}
      onClick={() => toggleProf(k, !prof.has(k))}
    >
      {prof.has(k) ? "✓ " : ""}
      {n}
    </button>
  );
  return (
    <section className="box" id="dalsi-udaje">
      <h2>Další údaje</h2>
      <p className="note">Stavy, které mění, které byliny jsou pro vás vhodné.</p>
      <div className="chips">{first.map(([k, n]) => chip(k, n))}</div>
      <details className="more-states" open={rest.some(([k]) => prof.has(k))}>
        <summary>Další stavy ▾</summary>
        <div className="chips">{rest.map(([k, n]) => chip(k, n))}</div>
      </details>
    </section>
  );
}
export function MojeLeky() {
  const { prof, toggleProf, meds, setMeds, medsOther, saveMedsOther, doma, toggleDoma } = useApp();
  const by = useMemo(() => risksByItem(prof), [prof]);
  // arriving from the profile (e.g. "Oblíbené"): scroll to that section and flash it
  useEffect(() => {
    const a = takePendingAnchor();
    if (a) window.setTimeout(() => scrollToAnchor(a), 150);
  }, []);
  const own = ownMeds(medsOther);
  const uzHerbs = [...prof].filter((f) => f.startsWith(UZ)).map((f) => f.slice(UZ.length));
  const supps = [...prof].filter((f) => f.startsWith(DS)).map((f) => f.slice(DS.length));
  const drop = (f: string) => toggleProf(f, false);
  // medicines typed by name that SÚKL places in a known group count for supplement rules too
  const lkMap = useMemo(() => new Map((D.lk ?? []).map(([n, g]) => [n.toUpperCase(), g])), []);
  const ownKeys = own.map((t) => lkMap.get(t.trim().toUpperCase())).filter((x): x is string => !!x);
  const allMeds = [...meds, ...ownKeys];

  const conds: Row[] = [
    ...FLAGS.map(([k, n]) => ({ k, n })),
    ...CONDS.map((c) => ({ k: c.k, n: c.n })),
  ]
    .filter((c) => c.k != "leky" && !LIFE.includes(c.k) && prof.has(c.k))
    .map((c) => ({
      id: "c:" + c.k,
      ic: "🩺",
      n: short(c.n),
      sub: "nemoc nebo stav",
      list: by.get(c.k) ?? [],
      drop: () => toggleProf(c.k, false),
    }));
  const uzivam: Row[] = [
    ...meds
      .filter((k) => MED[k])
      .map((k) => ({
        id: "m:" + k,
        ic: "💊",
        n: short(MED[k]!.n),
        sub: "léčí: " + (treatsMed(k) ?? "lék"),
        list: by.get("med:" + MED[k]!.n) ?? [],
        extra: medRules(k).length ? <RuleList k={k} /> : undefined,
        drop: () => setMeds(meds.filter((m) => m != k)),
      })),
    ...own.map((t) => {
      const tr = treatsName(t);
      return {
        id: "o:" + t,
        ic: "💊",
        n: t,
        sub: tr ? "léčí: " + tr : "lék",
        list: isKnownPlain(t) || tr ? [] : null,
        drop: () => saveMedsOther(own.filter((x) => x != t).join("\n")),
      };
    }),
    ...conds,
    ...suppRows(
      DS,
      { meds: allMeds, prof, herbs: [...uzHerbs, ...doma], supps },
      "doplněk – pravidelně",
      drop,
    ),
    ...uzHerbs
      .filter((k) => SP[k])
      .map((k) => ({
        id: UZ + k,
        ic: "🌿",
        n: short(SP[k]!.cz),
        sub: "bylina – pravidelně",
        list: [] as Risk[],
        extra: herbExtra(k, prof),
        tag: herbTag(k, prof),
        drop: () => toggleProf(UZ + k, false),
      })),
  ];
  const domaSupps = [...prof].filter((f) => f.startsWith(DSD)).map((f) => f.slice(DSD.length));
  const domaRows: Row[] = [
    ...[...prof]
      .filter((f) => f.startsWith(DM) && MED[f.slice(DM.length)])
      .map((f) => {
        const k = f.slice(DM.length);
        const m = MED[k]!;
        // what would clash if this medicine were taken
        const would = risksByItem(new Set([...prof, "med:" + k])).get("med:" + m.n) ?? [];
        return {
          id: f,
          ic: "💊",
          n: short(m.n),
          sub: "léčí: " + (treatsMed(k) ?? "lék"),
          list: would,
          extra: medRules(k).length ? <RuleList k={k} /> : undefined,
          drop: () => toggleProf(f, false),
        };
      }),
    ...[...prof]
      .filter((f) => f.startsWith(DMO))
      .map((f) => {
        const t = f.slice(DMO.length);
        const tr = treatsName(t);
        return {
          id: f,
          ic: "💊",
          n: t,
          sub: tr ? "léčí: " + tr : "lék doma",
          list: isKnownPlain(t) || tr ? [] : null,
          drop: () => toggleProf(f, false),
        };
      }),
    ...suppRows(
      DSD,
      { meds: allMeds, prof, herbs: [...uzHerbs, ...doma], supps: [...supps, ...domaSupps] },
      "doplněk doma",
      drop,
    ),
    ...doma
      .filter((k) => SP[k])
      .map((k) => ({
        id: "d:" + k,
        ic: "🌿",
        n: short(SP[k]!.cz),
        sub: "bylina doma",
        list: [] as Risk[],
        extra: herbExtra(k, prof),
        tag: herbTag(k, prof),
        drop: () => toggleDoma(k),
      })),
  ];
  return (
    <>
      <SouhlasZdravi />
      <Sekce title="Moje léky, nemoci a doplňky stravy" add="Přidat" mode="uzivam" id="leky-nemoci">
        <p className="note">
          Zadejte léky, které užíváte (i předepsané), své nemoci a doplňky stravy – aplikace
          pohlídá, které byliny s nimi nekombinovat.
        </p>
        <TabulkaGrp rows={uzivam} empty="Zatím nic." />
      </Sekce>
      <Sekce title="Léky a byliny, co mám doma" add="Přidat" mode="doma" id="doma">
        <Tabulka
          rows={domaRows}
          empty="Zatím nic. Patří sem i vše, co označíte 🏠 Mám doma v Atlasu."
        />
      </Sekce>
      <Aditivni herbs={[...uzHerbs, ...doma]} supps={[...supps, ...domaSupps]} />
      <DalsiUdaje />
      <Oblibene />
    </>
  );
}

/** F2: what on the lists works the same way and adds up. */
function Aditivni({ herbs, supps }: { herbs: string[]; supps: string[] }) {
  const a = additive(herbs, supps);
  if (!a.length) return null;
  return (
    <div className="alert warn add-fx">
      <b>Pozor na sčítání účinků</b>
      {a.map((x) => (
        <p key={x.k}>
          <b>{x.names.join(", ")}</b> – {x.t}.
        </p>
      ))}
      <small className="note">
        Koncept ke kontrole lékárníkem. Při pochybnostech se poraďte s lékárníkem.
      </small>
    </div>
  );
}
