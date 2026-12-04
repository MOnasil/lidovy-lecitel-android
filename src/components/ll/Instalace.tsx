import { useEffect, useState } from "react";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** "Install to the home screen": the browser's own prompt on Android/desktop Chrome,
 * a short how-to on iPhone (Safari has no prompt). Hidden once installed. */
export function Instalace() {
  const [ev, setEv] = useState<BIP | null>(null);
  const [ios, setIos] = useState(false);
  const [done, setDone] = useState(false);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone;
    if (standalone) return setDone(true);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const on = (e: Event) => {
      e.preventDefault();
      setEv(e as BIP);
    };
    const inst = () => setDone(true);
    window.addEventListener("beforeinstallprompt", on);
    window.addEventListener("appinstalled", inst);
    return () => {
      window.removeEventListener("beforeinstallprompt", on);
      window.removeEventListener("appinstalled", inst);
    };
  }, []);
  if (done || (!ev && !ios)) return null;
  return (
    <div className="box inst">
      <b>📲 Aplikace do telefonu</b>
      <p className="note">
        Přidejte si Lidového léčitele na plochu – otevře se jedním klepnutím a funguje i bez
        internetu.
      </p>
      {ev ? (
        <button
          type="button"
          className="btn"
          onClick={async () => {
            await ev.prompt();
            const r = await ev.userChoice;
            if (r.outcome == "accepted") setDone(true);
            setEv(null);
          }}
        >
          Přidat na plochu
        </button>
      ) : (
        <>
          <button type="button" className="btn" onClick={() => setHelp(!help)}>
            Jak na to v iPhonu
          </button>
          {help ? (
            <p className="note">
              V Safari klepněte dole na ikonu Sdílet (čtvereček se šipkou) a zvolte „Přidat na
              plochu“.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
