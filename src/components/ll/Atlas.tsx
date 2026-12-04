import { useState } from "react";
import { D, TOP, grade, norm, score } from "@/lib/ll/data";
import { TCM, growLabel } from "@/lib/ll/display";
import { photo } from "@/lib/ll/photos";
import { useApp } from "@/lib/ll/store";
import { riskOf } from "@/lib/ll/risks";
import { AtlasExtras } from "./Babske";
import { MineRow, SpeciesLink, XField, backTarget } from "./common";
import { AYUR } from "@/lib/ll/tradice";

/** How many herbs/mushrooms the Atlas shows before "Rozbalit vše". */
export const ATLAS_FIRST = 8;
const GW: Record<string, number> = { S: 4, A: 3, B: 2 };
/** Evidence weight: how many uses are backed by human studies and how strongly. */
export const evidenceWeight = (k: string) =>
  TOP.reduce((a, t) => a + (GW[grade(k, t.k) ?? ""] ?? 0), 0);

/** Groups (a herb belongs to one) – several chosen ones are added together. */
const KATS: [string, string][] = [
  ["bylina", "Byliny z ČR"],
  ["houba", "Houby"],
  ["exot", "Dovážené"],
  ["vcela", "Včelí produkty"],
  ["potr", "Potraviny"],
];
/** Properties – each chosen one must hold. */
const ATTRS: [string, string][] = [
  ["doma", "✓ Mám doma"],
  ["fav", "♡ Oblíbené"],
  ["tcm", "Čínská medicína"],
  ["ayur", "Ajurvéda"],
  ["cr", "Roste v ČR"],
  ["pest", "Lze pěstovat doma"],
];

/** Always-visible filters; the rest sit under "Další filtry". */
const MAIN_F: [string, string][] = [ATTRS[0]!, ATTRS[1]!, KATS[0]!];
const MORE_F: [string, string][] = [...KATS.slice(1), ...ATTRS.slice(2)];

/** Chosen filters from the UI state ("" or "vse" = nothing chosen = everything). */
export const filtersOf = (f: string) => f.split(",").filter((x) => x && x != "vse");

/** The Atlas list for the chosen filters and search, in the order the Atlas shows it. */
export function atlasList(f: string, search: string, doma: string[], favs: string[] = []) {
  const q = norm(search);
  const sel = filtersOf(f);
  const kats = sel.filter((x) => KATS.some((k) => k[0] == x));
  const attrs = sel.filter((x) => !KATS.some((k) => k[0] == x));
  const list = D.species.filter((s) => {
    if (s.k == "houby") return false;
    const gl = growLabel(s.k);
    const okK = !kats.length || kats.includes(s.kat);
    const okA = attrs.every(
      (a) =>
        (a == "tcm" && TCM.has(s.k)) ||
        (a == "ayur" && AYUR.has(s.k)) ||
        (a == "doma" && doma.includes(s.k)) ||
        (a == "fav" && favs.includes(s.k)) ||
        (a == "cr" && s.cr) ||
        (a == "pest" && (gl == D.grow["E"] || gl == D.grow["M"])),
    );
    return (
      okK && okA && (!q || norm(s.cz + " " + s.lat + " " + (s.ln || []).join(" ")).includes(q))
    );
  });
  // Without a search: the best-backed first.
  return q ? list : [...list].sort((a, b) => evidenceWeight(b.k) - evidenceWeight(a.k));
}

export function Atlas() {
  const { ui, setUI, doma, prof, favs } = useApp();
  // returning from a detail of a herb beyond the first page: keep the list expanded
  const [open, setOpen] = useState(() => {
    if (typeof window == "undefined") return false;
    const k = backTarget(window.location.pathname);
    return !!k && atlasList(ui.af, ui.as, doma, favs).findIndex((s) => s.k == k) >= ATLAS_FIRST;
  });
  const sel = filtersOf(ui.af);
  const q = norm(ui.as);
  const sorted = atlasList(ui.af, ui.as, doma, favs);
  const toggle = (k: string) =>
    setUI({ af: (sel.includes(k) ? sel.filter((x) => x != k) : [...sel, k]).join(",") || "vse" });
  const shown = q || open ? sorted : sorted.slice(0, ATLAS_FIRST);
  const moreOn = MORE_F.filter((x) => sel.includes(x[0])).length;
  const [moreOpen, setMoreOpen] = useState(moreOn > 0);
  return (
    <>
      <section className="box">
        <h2>Atlas bylin a hub</h2>
        <div className="ask">
          <XField value={ui.as} onClear={() => setUI({ as: "" })} onSearch={() => {}}>
            <input
              value={ui.as}
              onChange={(e) => setUI({ as: e.target.value })}
              placeholder="Hledat podle názvu"
              aria-label="Hledat v atlasu"
            />
          </XField>
        </div>
        <div className="chips">
          {MAIN_F.map((x) => (
            <button
              key={x[0]}
              type="button"
              className="chip"
              aria-pressed={sel.includes(x[0])}
              onClick={() => toggle(x[0])}
            >
              {x[1]}
            </button>
          ))}
          <button
            type="button"
            className="chip more-chip"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((o) => !o)}
          >
            Další filtry{moreOn ? ` (${moreOn})` : ""}{" "}
            <span aria-hidden="true">{moreOpen ? "▴" : "▾"}</span>
          </button>
          {sel.length ? (
            <button
              type="button"
              className="chip sm clear-sel"
              onClick={() => setUI({ af: "vse" })}
            >
              ✕ Zrušit výběr
            </button>
          ) : null}
        </div>
        {moreOpen ? (
          <div className="chips more-f">
            {MORE_F.map((x) => (
              <button
                key={x[0]}
                type="button"
                className="chip sm"
                aria-pressed={sel.includes(x[0])}
                onClick={() => toggle(x[0])}
              >
                {x[1]}
              </button>
            ))}
          </div>
        ) : null}
        {sel.includes("tcm") ? (
          <p className="note">
            Byliny a houby tradiční čínské medicíny. U každé ukazujeme, co z tradičního použití
            podporují studie.
          </p>
        ) : null}
        {sel.includes("ayur") ? (
          <p className="note">
            Byliny tradiční indické medicíny (ajurvédy). Tradiční použití není důkaz účinku – u
            každé ukazujeme, co z něj podporují studie.
          </p>
        ) : null}
        <p className="note">{sorted.length} druhů</p>
      </section>
      {sorted.length ? (
        <div className="tiles">
          {shown.map((s) => {
            const top = TOP.filter((t) => {
              const g = grade(s.k, t.k);
              return g && g != "C";
            })
              .sort((a, b) => score(s.k, b.k) - score(s.k, a.k))
              .slice(0, 2);
            const p = photo(s.k);
            const r = riskOf(s.k, prof);
            return (
              <div key={s.k} className={`tile-w${doma.includes(s.k) ? " home" : ""}`}>
                <SpeciesLink k={s.k} className="tile">
                  {p ? <img src={p} alt="" loading="lazy" width={480} height={360} /> : null}
                  {r ? (
                    <span
                      className={`tile-risk sev-${r.sev}`}
                      title={r.why ? `Pozor: ${r.why}` : "Pozor podle Moje zdraví"}
                    >
                      ⚠️
                    </span>
                  ) : null}
                  <div className="tx">
                    <h3>{s.cz}</h3>
                    <div className="lat">{s.lat}</div>
                    <div className="tags">
                      {top.map((t) => (
                        <span key={t.k} className="tag">
                          {t.n.split(",")[0]!.split(" a ")[0]}
                        </span>
                      ))}
                    </div>
                  </div>
                </SpeciesLink>
                <MineRow k={s.k} sm />
              </div>
            );
          })}
        </div>
      ) : (
        <p>Nic nenalezeno.</p>
      )}
      {shown.length < sorted.length ? (
        <div className="more-row">
          <button type="button" className="btn ghost" onClick={() => setOpen(true)}>
            Rozbalit vše ({sorted.length})
          </button>
        </div>
      ) : !q && open && sorted.length > ATLAS_FIRST ? (
        <div className="more-row">
          <button type="button" className="btn ghost" onClick={() => setOpen(false)}>
            Sbalit
          </button>
        </div>
      ) : null}
      {!sel.length && !q ? <AtlasExtras /> : null}
    </>
  );
}
