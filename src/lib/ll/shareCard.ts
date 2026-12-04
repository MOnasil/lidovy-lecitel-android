// "Sdílet": a picture card of the herb (photo, name, what studies suggest) for the clipboard.
import { D, SP, grade } from "./data";
import { hasPhoto, photoUrl } from "./photos";

const W = 1080;
const H = 1350;

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}

function wrap(c: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    const t = line ? line + " " + w : w;
    if (c.measureText(t).width > maxW && line) {
      out.push(line);
      line = w;
    } else line = t;
  }
  if (line) out.push(line);
  return out;
}

/** Topics where human studies suggest a benefit (strongest first), at most n. */
export function topUses(k: string, n = 3): string[] {
  const order = { A: 0, B: 1 } as Record<string, number>;
  return D.topics
    .map((t) => ({ t, g: grade(k, t.k) }))
    .filter((x) => x.g == "A" || x.g == "B")
    .sort((a, b) => order[a.g!]! - order[b.g!]!)
    .slice(0, n)
    .map((x) => x.t.n.toLowerCase());
}

export async function herbCard(k: string): Promise<Blob | null> {
  const s = SP[k];
  if (!s) return null;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d");
  if (!c) return null;
  c.fillStyle = "#F4F6EF";
  c.fillRect(0, 0, W, H);
  const photoH = 760;
  const src = hasPhoto(k) ? photoUrl(k, "1") : null;
  const im = src ? await loadImg(src) : null;
  if (im) {
    // cover-crop into the top area
    const r = Math.max(W / im.width, photoH / im.height);
    const w = im.width * r;
    const h = im.height * r;
    c.drawImage(im, (W - w) / 2, (photoH - h) / 2, w, h);
  } else {
    c.fillStyle = "#2F6B3A";
    c.fillRect(0, 0, W, photoH);
    c.font = "220px system-ui, sans-serif";
    c.textAlign = "center";
    c.fillText("🌿", W / 2, photoH / 2 + 80);
    c.textAlign = "left";
  }
  const x = 70;
  let y = photoH + 110;
  c.fillStyle = "#1f3524";
  c.font = "bold 72px system-ui, sans-serif";
  for (const l of wrap(c, s.cz, W - 2 * x).slice(0, 2)) {
    c.fillText(l, x, y);
    y += 82;
  }
  c.fillStyle = "#4b5a4d";
  c.font = "italic 44px system-ui, sans-serif";
  c.fillText(s.lat, x, y);
  y += 90;
  const uses = topUses(k);
  c.fillStyle = "#1f3524";
  c.font = "40px system-ui, sans-serif";
  const line = uses.length
    ? "Studie s lidmi naznačují přínos: " + uses.join(", ") + "."
    : "Tradičně používaná " + (s.kat == "houba" ? "houba." : "bylina.");
  for (const l of wrap(c, line, W - 2 * x).slice(0, 3)) {
    c.fillText(l, x, y);
    y += 54;
  }
  // footer
  c.fillStyle = "#2F6B3A";
  c.fillRect(0, H - 110, W, 110);
  c.fillStyle = "#ffffff";
  c.font = "bold 44px system-ui, sans-serif";
  c.fillText("🌿 Lidový léčitel", x, H - 42);
  return new Promise((res) => cv.toBlob((b) => res(b), "image/png"));
}
