export const EXPENSE_CATEGORIES = [
  "Moradia",
  "Contas da casa",
  "Mercado",
  "Alimentação fora",
  "Transporte",
  "Saúde",
  "Academia",
  "Celular e internet",
  "Assinaturas",
  "Higiene e limpeza",
  "Roupas e beleza",
  "Lazer",
  "Educação",
  "Outros",
] as const;

/** Tópicos do Orçamento (categorias criadas pelo casal entram em "Minhas categorias"). */
export const BUDGET_GROUPS: { title: string; emoji: string; categories: string[] }[] = [
  { title: "Casa e contas", emoji: "🏠", categories: ["Moradia", "Contas da casa", "Celular e internet", "Assinaturas", "Higiene e limpeza"] },
  { title: "Comida", emoji: "🍽️", categories: ["Mercado", "Alimentação fora"] },
  { title: "Transporte", emoji: "🚗", categories: ["Transporte"] },
  { title: "Saúde e bem-estar", emoji: "💪", categories: ["Saúde", "Academia", "Roupas e beleza"] },
  { title: "Lazer e estudos", emoji: "🎉", categories: ["Lazer", "Educação"] },
];

export const INCOME_CATEGORIES = ["Salário", "Extra", "Reembolso", "Outros"] as const;

export type Kind = "expense" | "income";

export const categoriesFor = (kind: Kind): readonly string[] =>
  kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

export const CATEGORY_EMOJI: Record<string, string> = {
  Moradia: "🏠",
  "Contas da casa": "💡",
  Mercado: "🛒",
  "Alimentação fora": "🍔",
  Transporte: "🚗",
  Saúde: "💊",
  Academia: "🏋️",
  "Celular e internet": "📱",
  Assinaturas: "📺",
  "Higiene e limpeza": "🧴",
  "Roupas e beleza": "👗",
  Lazer: "🎉",
  Educação: "📚",
  Outros: "📦",
  Salário: "💰",
  Extra: "✨",
  Reembolso: "↩️",
};

export const emojiFor = (c: string) => CATEGORY_EMOJI[c] ?? "📦";

/** Contas fixas sugeridas na primeira vez (valor 0 para preencher depois). */
export const DEFAULT_BILLS = [
  { name: "Aluguel / parcela do apartamento", due_day: 5, cadence: "monthly", category: "Moradia" },
  { name: "Condomínio", due_day: 10, cadence: "monthly", category: "Moradia" },
  { name: "IPTU", due_day: 10, cadence: "annual", annual_month: 1, category: "Moradia" },
  { name: "Água", due_day: 15, cadence: "monthly", category: "Contas da casa" },
  { name: "Luz", due_day: 15, cadence: "monthly", category: "Contas da casa" },
  { name: "Gás", due_day: 20, cadence: "monthly", category: "Contas da casa" },
  { name: "Internet", due_day: 10, cadence: "monthly", category: "Celular e internet" },
] as const;
