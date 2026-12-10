import Script from "next/script";

const THEME_BOOT = `(function(){try{var k='khafaji-theme';var t=localStorage.getItem(k);var d=document.documentElement;d.classList.remove('light','dark');if(t==='light'||t==='dark')d.classList.add(t);else if(window.matchMedia('(prefers-color-scheme: light)').matches)d.classList.add('light');else d.classList.add('dark');}catch(e){document.documentElement.classList.add('dark');}})();`;

/** FOUC-prevention theme boot — runs before hydration via next/script. */
export function ThemeScript() {
  return (
    <Script id="khafaji-theme-boot" strategy="beforeInteractive">
      {THEME_BOOT}
    </Script>
  );
}
