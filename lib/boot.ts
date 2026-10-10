// Shared by the server layout and the client stores. No "use client" here: the server must get the
// real strings (from a client file it only gets a reference, and the inline script breaks).

export const DEFAULT_LOCALE = "ar";
export const LOCALE_KEY = "bareeed.locale";
export const THEME_KEY = "bareeed.theme";

/** Runs before the first paint: sets lang/dir and the dark class from localStorage, so nothing flashes. */
export const bootScript =
  `try{var l=localStorage.getItem("${LOCALE_KEY}");if(l!=="en"&&l!=="ar")l="${DEFAULT_LOCALE}";document.documentElement.lang=l;document.documentElement.dir=l==="ar"?"rtl":"ltr"}catch(e){}` +
  `try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.classList.toggle("dark",t==="dark")}catch(e){}`;
