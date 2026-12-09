"use client";
import { useEffect, useState } from "react";

export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  return (
    <button
      className="btn-ghost text-sm"
      aria-label="Alternar tema claro e escuro"
      onClick={() => {
        const next = !dark;
        setDark(next);
        document.documentElement.classList.toggle("dark", next);
        try { localStorage.setItem("theme", next ? "dark" : "light"); } catch {}
      }}
    >
      {dark ? "☀️" : "🌙"}{compact ? "" : dark ? " Modo claro" : " Modo escuro"}
    </button>
  );
}
