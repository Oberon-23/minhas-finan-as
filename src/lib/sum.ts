/** Lê um número em formato brasileiro ("3.982,50", "3982,5", "R$ 4414"). */
function num(raw: string): number | null {
  let t = raw.replace(/R\$|\s/g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

/** Soma uma expressão como "3982 + 4414" ou "3.982,50 + 4.414 - 100". Null se algum trecho for inválido. */
export function sumExpression(input: string): number | null {
  const parts = input.replace(/[−–]/g, "-").match(/[+-]?[^+-]+/g);
  if (!parts) return null;
  let total = 0;
  for (const p of parts) {
    const sign = p.trim().startsWith("-") ? -1 : 1;
    const n = num(p.replace(/^[+-]/, ""));
    if (n === null) return null;
    total += sign * n;
  }
  return Math.round(total * 100) / 100;
}
