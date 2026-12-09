import { getContext } from "@/lib/data";
import type { Bill } from "@/lib/types";

export const dynamic = "force-dynamic";

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const brl = (n: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);

/** Próxima data de vencimento a partir de hoje. */
function nextDue(b: Bill, today: Date) {
  const day = Math.min(b.due_day, 28);
  if (b.cadence === "annual") {
    const m = (b.annual_month ?? 1) - 1;
    let d = new Date(today.getFullYear(), m, day);
    if (d < today) d = new Date(today.getFullYear() + 1, m, day);
    return d;
  }
  let d = new Date(today.getFullYear(), today.getMonth(), day);
  if (d < new Date(today.getFullYear(), today.getMonth(), today.getDate())) d = new Date(today.getFullYear(), today.getMonth() + 1, day);
  return d;
}

export async function GET() {
  const { sb } = await getContext();
  const { data } = await sb.from("bills").select("*").eq("active", true).order("due_day");
  const today = new Date();
  const stamp = `${ymd(today)}T${pad(today.getUTCHours())}${pad(today.getUTCMinutes())}00Z`;
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Contas Casal//PT-BR", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Contas Casal", "X-WR-TIMEZONE:America/Sao_Paulo"];

  for (const b of (data ?? []) as Bill[]) {
    const start = nextDue(b, today);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
    const amount = Number(b.amount);
    const rule = b.cadence === "annual" ? "RRULE:FREQ=YEARLY" : `RRULE:FREQ=MONTHLY;BYMONTHDAY=${b.due_day > 28 ? -1 : b.due_day}`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:conta-${b.id}@contas-casal`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(start)}`,
      `DTEND;VALUE=DATE:${ymd(end)}`,
      rule,
      `SUMMARY:${esc(`💸 Vence: ${b.name}${amount ? ` (${brl(amount)})` : ""}`)}`,
      `DESCRIPTION:${esc(`Conta da casa. Vence todo dia ${b.due_day}${b.cadence === "annual" ? " (anual)" : ""}.`)}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(`Amanhã vence: ${b.name}`)}`, "TRIGGER:-PT15H", "END:VALARM",
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(`Hoje vence: ${b.name}`)}`, "TRIGGER:PT9H", "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="contas-casal.ics"', "Cache-Control": "no-store" },
  });
}
