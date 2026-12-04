// GDPR in the app: explicit consent to processing health data with the account, data export,
// withdrawing the consent and deleting the account. Draft wording, to be checked by a lawyer.
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useApp } from "@/lib/ll/store";

const czDate = (d: string) => {
  const [y, m, dd] = d.split("-");
  return y && m && dd ? `${+dd}. ${+m}. ${y}` : d;
};

/** Consent box shown to a signed-in user who has not consented yet (Moje zdraví, Profil). */
export function SouhlasZdravi() {
  const { account, consent, giveConsent, withdrawConsent } = useApp();
  const [busy, setBusy] = useState(false);
  if (!account || consent) return null;
  return (
    <section className="box consent" aria-label="Souhlas se zpracováním údajů o zdraví">
      <h3>Souhlas se zpracováním údajů o zdraví</h3>
      <p>
        Léky, nemoci, doplňky a stavy jako těhotenství jsou údaje o zdraví. Abychom je mohli uložit
        k vašemu účtu (a měli je na všech zařízeních), potřebujeme váš výslovný souhlas. Souhlas
        můžete kdykoli odvolat v profilu.
      </p>
      <p className="note">
        Podrobnosti v <Link to="/soukromi">Zásadách ochrany osobních údajů</Link>.
      </p>
      <div className="row-btns">
        <button type="button" className="btn" onClick={giveConsent}>
          Souhlasím
        </button>
        <button
          type="button"
          className="btn ghost"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await withdrawConsent();
            setBusy(false);
          }}
        >
          Nesouhlasím – smazat údaje o zdraví z účtu
        </button>
      </div>
    </section>
  );
}

/** Profile section "Moje údaje": consent status, export, withdraw consent, delete account. */
export function MojeUdaje() {
  const { account, consent, withdrawConsent, deleteAccount, prof, medsOther, doma } = useApp();
  const [ask, setAsk] = useState<"" | "odvolat" | "smazat">("");
  const [msg, setMsg] = useState("");
  const exportData = () => {
    const data = {
      vytvoreno: new Date().toISOString(),
      ucet: account ? { email: account.email, jmeno: account.name } : null,
      souhlas_zdravi: consent || null,
      profil: [...prof],
      jine_leky: medsOther,
      mam_doma: doma,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "lidovy-lecitel-moje-udaje.json";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <section className="box" id="moje-udaje">
      <h3>Moje údaje a souhlas</h3>
      {msg ? (
        <p className="alert ok" role="status">
          {msg}
        </p>
      ) : null}
      {account ? (
        <p className="note">
          {consent
            ? `Souhlas se zpracováním údajů o zdraví jste udělili ${czDate(consent)}.`
            : "Souhlas se zpracováním údajů o zdraví zatím nemáte udělený."}
        </p>
      ) : (
        <p className="note">
          Bez přihlášení zůstávají vaše údaje jen v tomto zařízení a nikam se neodesílají.
        </p>
      )}
      <div className="row-btns">
        <button type="button" className="btn ghost" onClick={exportData}>
          ⬇️ Stáhnout moje údaje
        </button>
        {account && consent ? (
          <button type="button" className="btn ghost" onClick={() => setAsk("odvolat")}>
            Odvolat souhlas
          </button>
        ) : null}
        {account ? (
          <button type="button" className="btn ghost danger" onClick={() => setAsk("smazat")}>
            🗑️ Smazat účet
          </button>
        ) : null}
      </div>
      {ask ? (
        <div className="alert crit" role="alertdialog" aria-label="Potvrzení">
          <p>
            {ask == "odvolat" ? (
              <>
                <b>Odvolat souhlas?</b> Z účtu i z tohoto zařízení smažeme léky, nemoci, doplňky,
                stavy, oblíbené a seznam Mám doma. Nejde to vrátit.
              </>
            ) : (
              <>
                <b>Smazat účet?</b> Smažeme všechny údaje profilu z účtu i z tohoto zařízení a
                odhlásíme vás. Nejde to vrátit. Úplné odstranění přihlašovacího e-mailu vyřídíme na
                žádost poslanou přes 💬 Komentář.
              </>
            )}
          </p>
          <div className="row-btns">
            <button
              type="button"
              className="btn danger"
              onClick={async () => {
                const ok = ask == "odvolat" ? await withdrawConsent() : await deleteAccount();
                setAsk("");
                setMsg(
                  ok
                    ? ask == "odvolat"
                      ? "✓ Souhlas jsme odvolali a údaje o zdraví smazali."
                      : "✓ Údaje účtu jsme smazali a odhlásili vás."
                    : "Něco se nepovedlo. Zkuste to prosím znovu.",
                );
              }}
            >
              {ask == "odvolat" ? "Odvolat a smazat" : "Smazat účet"}
            </button>
            <button type="button" className="btn ghost" onClick={() => setAsk("")}>
              Zrušit
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
