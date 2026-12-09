"use client";
import { useEffect, useState } from "react";
import { IconMoon, IconSun } from "./Icons";

export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  return (
    <button
      className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-mute transition hover:bg-wash hover:text-ink"
      aria-label="Alternar tema claro e escuro"
      onClick={() => {
        const next = !dark;
        setDark(next);
        document.documentElement.classList.toggle("dark", next);
        try { localStorage.setItem("theme", next ? "dark" : "light"); } catch {}
      }}
    >
      {dark ? <IconSun /> : <IconMoon />}{compact ? "" : dark ? "Modo claro" : "Modo escuro"}
    </button>
  );
}
