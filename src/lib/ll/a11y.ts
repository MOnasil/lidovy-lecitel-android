// Reading comfort set in the profile: larger text (only in this browser).

export const KEY_FONT = "ll-pismo";
export type FontSize = "n" | "l" | "xl";

export function applyFont(f: FontSize) {
  const c = document.documentElement.classList;
  c.toggle("fs-l", f == "l");
  c.toggle("fs-xl", f == "xl");
}

/** Inline script for <head>: applies the text size before first paint (and drops the old contrast class). */
export const A11Y_BOOT_SCRIPT = `try{var f=JSON.parse(localStorage.getItem("${KEY_FONT}"));if(f==="l"||f==="xl")document.documentElement.classList.add("fs-"+f);localStorage.removeItem("ll-kontrast")}catch(e){}`;
