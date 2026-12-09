import type { Kind } from "./categories";

export type ParsedEntry = {
  kind: Kind;
  amount: number | null;
  description: string;
  category: string;
  date: string; // YYYY-MM-DD
};

const KEYWORDS: [string, string[]][] = [
  ["Mercado", ["mercado", "supermercado", "feira", "atacadao", "atacadão", "hortifruti", "padaria", "açougue", "acougue"]],
  ["Alimentação fora", ["ifood", "restaurante", "lanche", "pizza", "hamburguer", "hambúrguer", "almoço", "almoco", "jantar", "café", "cafe", "sorvete", "bar "]],
  ["Transporte", ["uber", "99", "gasolina", "combustivel", "combustível", "onibus", "ônibus", "passagem", "estacionamento", "pedagio", "pedágio"]],
  ["Saúde", ["farmacia", "farmácia", "remedio", "remédio", "consulta", "exame", "dentista", "médico", "medico"]],
  ["Academia", ["academia", "personal", "suplemento", "whey"]],
  ["Celular e internet", ["celular", "plano", "internet", "wifi", "recarga", "claro", "vivo", "tim"]],
  ["Assinaturas", ["netflix", "spotify", "claude", "chatgpt", "youtube", "prime", "disney", "hbo", "assinatura", "icloud"]],
  ["Higiene e limpeza", ["higiene", "shampoo", "sabonete", "papel higienico", "papel higiênico", "limpeza", "detergente", "desodorante", "pasta de dente"]],
  ["Roupas e beleza", ["roupa", "tênis", "tenis", "sapato", "salão", "salao", "cabelo", "unha", "maquiagem", "perfume"]],
  ["Lazer", ["cinema", "show", "viagem", "passeio", "jogo", "bar", "festa", "ingresso"]],
  ["Educação", ["curso", "faculdade", "mensalidade", "livro", "udemy"]],
  ["Contas da casa", ["luz", "energia", "agua", "água", "gás", "gas "]],
  ["Moradia", ["aluguel", "condominio", "condomínio", "iptu", "financiamento"]],
];

const INCOME_WORDS = ["salario", "salário", "recebi", "recebimento", "freela", "freelance", "renda", "pagamento recebido", "bonus", "bônus", "13º", "decimo", "décimo", "reembolso"];

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** "1.250,50" | "85,90" | "85.90" | "85" -> number */
export function parseAmount(raw: string): number | null {
  let s = raw.replace(/[^\d.,]/g, "");
  if (!s) return null;
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma > -1 && lastDot > -1) {
    // o último separador é o decimal
    s = lastComma > lastDot ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (lastComma > -1) {
    s = s.replace(",", ".");
  } else if (lastDot > -1) {
    // "1.250" = milhar; "85.90" = decimal
    const decimals = s.length - lastDot - 1;
    if (decimals === 3) s = s.replace(/\./g, "");
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

export function guessCategory(text: string, kind: Kind): string {
  const t = ` ${text.toLowerCase()} `;
  if (kind === "income") return /reembolso/.test(t) ? "Reembolso" : /sal[aá]rio|13|d[eé]cimo/.test(t) ? "Salário" : "Extra";
  for (const [cat, words] of KEYWORDS) if (words.some((w) => t.includes(w))) return cat;
  return "Outros";
}

export function parseEntry(input: string, now = new Date()): ParsedEntry {
  let text = input.trim();
  const lower = text.toLowerCase();

  // data
  let date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dm = lower.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  const dayOnly = lower.match(/\bdia (\d{1,2})\b/);
  if (/\banteontem\b/.test(lower)) {
    date.setDate(date.getDate() - 2);
    text = text.replace(/anteontem/i, "");
  } else if (/\bontem\b/.test(lower)) {
    date.setDate(date.getDate() - 1);
    text = text.replace(/ontem/i, "");
  } else if (/\bhoje\b/.test(lower)) {
    text = text.replace(/hoje/i, "");
  } else if (dm) {
    const y = dm[3] ? (dm[3].length === 2 ? 2000 + Number(dm[3]) : Number(dm[3])) : now.getFullYear();
    date = new Date(y, Number(dm[2]) - 1, Number(dm[1]));
    text = text.replace(dm[0], "");
  } else if (dayOnly) {
    date = new Date(now.getFullYear(), now.getMonth(), Number(dayOnly[1]));
    text = text.replace(dayOnly[0], "");
  }

  // valor: pega o maior candidato numérico fora de datas
  const matches = [...text.matchAll(/(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)/gi)];
  let amount: number | null = null;
  let amountToken = "";
  for (const m of matches) {
    const v = parseAmount(m[1]);
    if (v !== null && (amount === null || v > amount)) {
      amount = v;
      amountToken = m[0];
    }
  }
  if (amountToken) text = text.replace(amountToken, "");

  const kind: Kind = INCOME_WORDS.some((w) => lower.includes(w)) ? "income" : "expense";
  const description = text
    .replace(/\b(reais|real|gastei|paguei|comprei|no|na|de|em|r\$)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const clean = description ? description.charAt(0).toUpperCase() + description.slice(1) : input.trim();

  return { kind, amount, description: clean, category: guessCategory(lower, kind), date: iso(date) };
}
