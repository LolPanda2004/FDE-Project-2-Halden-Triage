"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";
import { USE_MOCK } from "@/lib/api";
import { OPEN_TOUR_EVENT } from "./Tour";

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/audit", label: "Data audit" },
  { href: "/model", label: "Classic model" },
  { href: "/compare", label: "Router comparison" },
  { href: "/explore", label: "Confusion explorer" },
  { href: "/glossary", label: "Glossary" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="border-b border-hair bg-surface">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href="/" className="text-lg font-bold no-underline text-fg" style={{ color: "var(--fg)", textDecoration: "none" }}>
          Halden Router Console
        </Link>
        {USE_MOCK && (
          <span className="text-sm px-2 py-0.5 rounded bg-warn-bg text-warn-fg font-semibold">Mock data</span>
        )}
        <div className="flex flex-wrap gap-2 ml-auto">
          <button
            type="button"
            className="btn btn-small"
            data-tour="help"
            onClick={() => window.dispatchEvent(new Event(OPEN_TOUR_EVENT))}
          >
            Help / Tour
          </button>
          <ThemeToggle />
        </div>
        <nav aria-label="Main" className="w-full">
          <ul className="flex flex-wrap gap-1">
            {NAV.map((item) => {
              const current = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={current ? "page" : undefined}
                    className={
                      "inline-flex items-center min-h-10 px-3 rounded font-semibold no-underline " +
                      (current ? "bg-accent text-accent-fg" : "hover:underline")
                    }
                    style={current ? { color: "var(--accent-fg)", textDecoration: "none" } : { textDecoration: "none" }}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
