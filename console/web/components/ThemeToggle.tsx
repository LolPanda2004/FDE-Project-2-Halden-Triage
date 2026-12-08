"use client";
import { useEffect, useState } from "react";

function systemDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Dark mode switch. Follows the system until the user picks; the choice is saved. */
export default function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("halden-theme");
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => {
      const s = localStorage.getItem("halden-theme");
      setDark(s === "dark" ? true : s === "light" ? false : mq.matches);
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDark(saved === "dark" ? true : saved === "light" ? false : systemDark());
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    localStorage.setItem("halden-theme", next ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", next ? "dark" : "light");
  }

  return (
    <button type="button" className="btn btn-small" aria-pressed={dark ?? false} onClick={toggle} disabled={dark === null}>
      <span aria-hidden="true">{dark ? "☾" : "☀"}</span>
      Dark mode
    </button>
  );
}
