// "Dlouhověkost a zdravé stárnutí": a short intro and popular longevity supplements whose
// benefit in people is not proven yet. Draft for review by a pharmacist.

const HYPE: [string, string][] = [
  [
    "NMN a NR (prekurzory NAD⁺)",
    "U lidí zvyšují hladinu NAD⁺ v krvi. Zda to prodlužuje život nebo zpomaluje stárnutí, zatím žádná studie neukázala.",
  ],
  [
    "Resveratrol",
    "Slibné výsledky u kvasinek a myší se u lidí většinou nepotvrdily. Ve vyšších dávkách může dráždit trávení a ovlivnit srážlivost krve.",
  ],
  [
    "Spermidin",
    "Malé studie u starších lidí naznačují možný vliv na paměť, výsledky jsou ale nejednotné.",
  ],
  [
    "Fisetin",
    "Zkoumá se jako látka odstraňující „stárnoucí“ buňky. Data jsou zatím hlavně z pokusů na zvířatech, studie s lidmi probíhají.",
  ],
  [
    "Urolithin A",
    "Několik menších studií naznačuje mírné zlepšení svalové vytrvalosti u starších lidí. Dlouhodobá data chybějí.",
  ],
  [
    "Pterostilben",
    "Příbuzný resveratrolu. Studií s lidmi je málo, v jedné se zvýšil LDL cholesterol.",
  ],
  [
    "Kolagen",
    "Studie naznačují mírný vliv na pružnost a hydrataci pleti a na klouby. Na stárnutí celého těla důkazy nejsou.",
  ],
  [
    "Astaxanthin",
    "Antioxidant z řas. Malé studie zkoumaly pleť a únavu, výsledky jsou nejednotné.",
  ],
  [
    "GlyNAC (glycin + N-acetylcystein)",
    "Jedna malá pilotní studie u starších lidí ukázala zlepšení některých ukazatelů. Zatím je to příliš málo na doporučení.",
  ],
  [
    "Taurin",
    "Po studii na zvířatech z roku 2023 je populární. U lidí zatím nevíme, zda doplňování stárnutí ovlivní.",
  ],
  [
    "Alfa-ketoglutarát (AKG)",
    "Prodloužil život myším. Studie s lidmi jsou malé a výsledky na tzv. biologický věk nejsou ověřené.",
  ],
];

export function StariIntro() {
  return (
    <div className="box stari-intro">
      <p>
        Žádná bylina ani doplněk prokazatelně neprodlužuje život. Studie s lidmi zkoumaly dílčí cíle
        zdravého stárnutí: paměť, sílu svalů, kosti, cévy, spánek a imunitu. Byliny níže mají studie
        právě na tyto cíle.
      </p>
      <p className="note">
        Nejvíc pro zdravé stárnutí podle studií dělá pohyb (včetně posilování), spánek, pestrá
        strava a nekouření.
      </p>
    </div>
  );
}

export function StariHype() {
  return (
    <details className="box gen-box stari-hype">
      <summary>Populární, ale neověřené ▾</summary>
      <p className="note">
        O těchto látkách se hodně mluví v souvislosti s „biohackingem“. Účinek na stárnutí u lidí
        zatím ověřený není. Před užíváním se poraďte s lékařem nebo lékárníkem, zvlášť pokud berete
        léky.
      </p>
      <ul className="hype-list">
        {HYPE.map(([n, t]) => (
          <li key={n}>
            <b>{n}:</b> {t}
          </li>
        ))}
      </ul>
    </details>
  );
}
