"use client";
import { createContext, useContext, useMemo } from "react";
import { CATEGORY_EMOJI, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/categories";

export type CustomCategory = { name: string; emoji: string };
type Value = { custom: CustomCategory[]; expense: string[]; income: string[]; emojiFor: (c: string) => string; isCustom: (c: string) => boolean };

const make = (custom: CustomCategory[]): Value => {
  const map = new Map(custom.map((c) => [c.name, c.emoji]));
  return {
    custom,
    expense: [...EXPENSE_CATEGORIES.filter((c) => c !== "Outros"), ...custom.map((c) => c.name), "Outros"],
    income: [...INCOME_CATEGORIES],
    emojiFor: (c) => map.get(c) ?? CATEGORY_EMOJI[c] ?? "📦",
    isCustom: (c) => map.has(c),
  };
};

const Ctx = createContext<Value>(make([]));
export const useCategories = () => useContext(Ctx);

/** Categorias padrão + as que o casal criou (com emoji próprio). */
export function CategoriesProvider({ custom, children }: { custom: CustomCategory[]; children: React.ReactNode }) {
  const v = useMemo(() => make(custom), [custom]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
