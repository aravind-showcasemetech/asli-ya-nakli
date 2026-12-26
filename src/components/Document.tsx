import type { Viewport } from "next";
import "@/components/fonts";
import "@/app/globals.css";

/** Runs before the first paint, so the page never flashes in the wrong colours. */
const SET_THEME = `try{var t=localStorage.getItem("theme")}catch(e){}document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")`;

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1116" },
  ],
};

/** The html element, shared by the two root layouts. */
export function Document({ lang, children }: { lang: string; children: React.ReactNode }) {
  return (
    <html lang={lang} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: SET_THEME }} />
        {children}
      </body>
    </html>
  );
}
