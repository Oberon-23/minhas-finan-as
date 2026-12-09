export const brl = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n || 0);

/** "2026-12" */
export const monthKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

export const shiftMonth = (key: string, delta: number) => {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
};

export const monthLabel = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  const s = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(
    new Date(y, m - 1, 1),
  );
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export const monthRange = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return { from: `${key}-01`, to: `${key}-${String(last).padStart(2, "0")}` };
};

export const dayLabel = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "short" }).format(
    new Date(y, m - 1, d),
  );
};

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const monthShort = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(new Date(y, m - 1, 1)).replace(".", "");
};

export const PALETTE = ["#2a46f5", "#ff4f72", "#0fa37f", "#f2a31b", "#8a5cf6", "#14a6d6", "#e0662b", "#7b8497", "#c7399a", "#5c8a1e"];

/** Janela fixa de 6 meses: termina no mês atual e só se move se o mês aberto estiver fora dela. */
export const chartWindow = (month: string, nowKey: string) => {
  let end = nowKey;
  let start = shiftMonth(end, -5);
  if (month < start) { start = month; end = shiftMonth(month, 5); }
  else if (month > end) { end = month; start = shiftMonth(month, -5); }
  return { start, end };
};

/** Primeira letra maiúscula, sem mexer no resto. */
export const capFirst = (t: string) => (t ? t.charAt(0).toLocaleUpperCase("pt-BR") + t.slice(1) : t);

/** Máscara de dinheiro: só dígitos, que entram pelos centavos. "5000" -> "R$ 50,00". */
export function maskMoney(raw: string): string {
  const digits = raw.replace(/\D/g, "").replace(/^0+/, "").slice(0, 11);
  if (!digits) return "";
  const cents = Number(digits);
  return "R$ " + new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100);
}

/** 1234.5 -> "R$ 1.234,50" (vazio se for 0 ou inválido). */
export const moneyFromNumber = (n: number | null | undefined) =>
  n && n > 0 ? maskMoney(String(Math.round(n * 100))) : "";
