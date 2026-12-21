// Dark by default (owner: "default dark theme"); a site can open light instead
// (SITE.theme.defaultMode). A visitor's own choice is remembered in
// localStorage and applied before first paint.
import { SITE } from "@/site.config";

export const THEME_KEY = "theme";
export const DEFAULT_MODE: "light" | "dark" = SITE.theme.defaultMode === "light" ? "light" : "dark";
// th1, the default-theme A/B (lib/xp.ts, 19 Dec - 1 Jan): the test kit's boot script (which layout.tsx runs BEFORE this one) marks
// <html data-xp-th1="light|dark"> while the test runs. A browser with no saved theme the first time it meets the test is marked
// TH1_IN and opens in its arm's theme; a saved choice (before or during the test) always wins; after the test, DEFAULT_MODE again.
export const TH1_IN = "xp-th1-in";
export const THEME_BOOT_SCRIPT = `(function(){var e=document.documentElement,t="${DEFAULT_MODE}";try{var a=e.getAttribute("data-xp-th1"),s=localStorage.getItem("${THEME_KEY}");if(s==="light"||s==="dark")t=s;else{if(a&&!localStorage.getItem("${TH1_IN}"))localStorage.setItem("${TH1_IN}","1");if((a==="light"||a==="dark")&&localStorage.getItem("${TH1_IN}")==="1")t=a}}catch(x){}e.setAttribute("data-theme",t)})();`;

/** The theme the boot script applies. Pure; kept in step with THEME_BOOT_SCRIPT by tests/theme-th1.test.ts. */
export function bootTheme(saved: string | null | undefined, arm: string | null | undefined, inTest: boolean): "light" | "dark" {
  if (saved === "light" || saved === "dark") return saved;
  return inTest && (arm === "light" || arm === "dark") ? arm : DEFAULT_MODE;
}

export type Theme = "light" | "dark";
/** The theme an attribute value names (anything but "light" is dark, the default). */
export function themeFrom(value: string | null | undefined): Theme {
  return value === "light" ? "light" : "dark";
}
