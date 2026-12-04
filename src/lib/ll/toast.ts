/** Small banner at the bottom of the screen ("Přidáno do Chci koupit…"); shown by <Toast/> in the layout. */
export type ToastMsg = { t: string; to?: string; link?: string; warn?: boolean };
const EV = "ll-toast";

export function showToast(m: ToastMsg) {
  if (typeof window == "undefined") return;
  window.dispatchEvent(new CustomEvent<ToastMsg>(EV, { detail: m }));
}

export function onToast(f: (m: ToastMsg) => void): () => void {
  const h = (e: Event) => f((e as CustomEvent<ToastMsg>).detail);
  window.addEventListener(EV, h);
  return () => window.removeEventListener(EV, h);
}
