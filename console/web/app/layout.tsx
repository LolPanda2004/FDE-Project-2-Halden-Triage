import type { Metadata } from "next";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import Tour from "@/components/Tour";

export const metadata: Metadata = {
  title: { default: "Halden Router Console", template: "%s · Halden Router Console" },
  description: "Plain-language results of the Halden Credit complaint router project.",
};

// Sets the saved theme before first paint, so there is no flash.
const themeScript = `try{var t=localStorage.getItem("halden-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen flex flex-col">
        <a href="#main" className="skip-link">
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 focus:outline-none">
          {children}
        </main>
        <footer className="border-t border-hair mt-10">
          <div className="max-w-6xl mx-auto px-4 py-4 text-sm text-muted">
            MLflow (mlflow.db) is the official record; this console only reads it.
          </div>
        </footer>
        <Tour />
      </body>
    </html>
  );
}
