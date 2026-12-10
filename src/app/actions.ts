"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";
import { DEFAULT_BILLS, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/categories";
import { capFirst, monthRange, todayISO } from "@/lib/format";

type Result = { ok: true } | { ok: false; error: string };
const done = (): Result => {
  revalidatePath("/", "layout");
  return { ok: true };
};
const fail = (error: string): Result => ({ ok: false, error });

export type TxInput = {
  id?: string;
  kind: "expense" | "income";
  amount: number;
  category: string;
  description: string;
  date: string;
  paid_by: string | null;
  emoji?: string;
};

function validTx(t: TxInput) {
  if (!(t.amount > 0) || t.amount > 10_000_000) return "Informe um valor maior que zero.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date)) return "Data inválida.";
  if (!t.category) return "Escolha uma categoria.";
  return null;
}

export async function saveTransaction(t: TxInput): Promise<Result> {
  const bad = validTx(t);
  if (bad) return fail(bad);
  const { sb, me, householdId } = await getContext();
  const row = {
    kind: t.kind,
    amount: Math.round(t.amount * 100) / 100,
    category: t.category,
    description: capFirst(t.description.trim().slice(0, 200)),
    date: t.date,
    paid_by: t.paid_by,
    emoji: (t.emoji ?? "").trim().slice(0, 16) || null,
  };
  const { error } = t.id
    ? await sb.from("transactions").update(row).eq("id", t.id)
    : await sb.from("transactions").insert({ ...row, household_id: householdId, created_by: me.id });
  return error ? fail("Não foi possível salvar.") : done();
}

export async function deleteTransaction(id: string): Promise<Result> {
  const { sb } = await getContext();
  const { error } = await sb.from("transactions").delete().eq("id", id);
  return error ? fail("Não foi possível excluir.") : done();
}

export type BillInput = {
  id?: string;
  name: string;
  amount: number;
  due_day: number;
  cadence: "monthly" | "annual";
  annual_month: number | null;
  category: string;
  emoji?: string;
};

export async function saveBill(b: BillInput): Promise<Result> {
  if (!b.name.trim()) return fail("Dê um nome para a conta.");
  if (!(b.due_day >= 1 && b.due_day <= 31)) return fail("Dia de vencimento inválido.");
  if (b.cadence === "annual" && !(b.annual_month && b.annual_month >= 1 && b.annual_month <= 12)) return fail("Escolha o mês da cobrança anual.");
  const { sb, householdId } = await getContext();
  const row = {
    name: capFirst(b.name.trim().slice(0, 80)),
    amount: Math.max(0, Math.round((b.amount || 0) * 100) / 100),
    due_day: b.due_day,
    cadence: b.cadence,
    annual_month: b.cadence === "annual" ? b.annual_month : null,
    category: b.category,
    emoji: (b.emoji ?? "").trim().slice(0, 16) || null,
  };
  const { error } = b.id
    ? await sb.from("bills").update(row).eq("id", b.id)
    : await sb.from("bills").insert({ ...row, household_id: householdId });
  return error ? fail("Não foi possível salvar a conta.") : done();
}

export async function deleteBill(id: string): Promise<Result> {
  const { sb } = await getContext();
  const { error } = await sb.from("bills").delete().eq("id", id);
  return error ? fail("Não foi possível excluir.") : done();
}

export async function seedDefaultBills(): Promise<Result> {
  const { sb, householdId } = await getContext();
  const { count } = await sb.from("bills").select("id", { count: "exact", head: true });
  if (count) return fail("Já existem contas cadastradas.");
  const rows = DEFAULT_BILLS.map((b) => ({
    household_id: householdId,
    name: b.name,
    due_day: b.due_day,
    cadence: b.cadence,
    annual_month: "annual_month" in b ? b.annual_month : null,
    category: b.category,
    amount: 0,
  }));
  const { error } = await sb.from("bills").insert(rows);
  return error ? fail("Não foi possível criar as contas.") : done();
}

/** Marca a conta como paga no mês e lança a despesa correspondente. */
export async function payBill(billId: string, month: string, amount: number, paidBy: string | null): Promise<Result> {
  if (!/^\d{4}-\d{2}$/.test(month)) return fail("Mês inválido.");
  if (!(amount > 0)) return fail("Informe o valor pago.");
  const { sb, me, householdId } = await getContext();
  const { data: bill } = await sb.from("bills").select("id,name,category,due_day,emoji").eq("id", billId).single();
  if (!bill) return fail("Conta não encontrada.");

  const { data: existing } = await sb.from("bill_payments").select("id").eq("bill_id", billId).eq("month", month).maybeSingle();
  if (existing) return fail("Esta conta já foi paga neste mês.");

  const { to } = monthRange(month);
  const today = todayISO();
  const date = today.startsWith(month) ? today : `${month}-${String(Math.min(bill.due_day, Number(to.slice(8)))).padStart(2, "0")}`;

  const { data: tx, error: e1 } = await sb
    .from("transactions")
    .insert({
      household_id: householdId,
      kind: "expense",
      amount: Math.round(amount * 100) / 100,
      category: bill.category,
      description: bill.name,
      emoji: bill.emoji ?? null,
      date,
      paid_by: paidBy,
      created_by: me.id,
    })
    .select("id")
    .single();
  if (e1 || !tx) return fail("Não foi possível lançar o pagamento.");

  const { error: e2 } = await sb.from("bill_payments").insert({ bill_id: billId, household_id: householdId, month, transaction_id: tx.id });
  if (e2) {
    await sb.from("transactions").delete().eq("id", tx.id);
    return fail("Não foi possível registrar o pagamento.");
  }
  return done();
}

export async function unpayBill(billId: string, month: string): Promise<Result> {
  const { sb } = await getContext();
  const { data: p } = await sb.from("bill_payments").select("id,transaction_id").eq("bill_id", billId).eq("month", month).maybeSingle();
  if (!p) return done();
  await sb.from("bill_payments").delete().eq("id", p.id);
  if (p.transaction_id) await sb.from("transactions").delete().eq("id", p.transaction_id);
  return done();
}

export async function saveBudget(category: string, limit: number): Promise<Result> {
  if (!category) return fail("Escolha uma categoria.");
  const { sb, householdId } = await getContext();
  if (!(limit > 0)) {
    await sb.from("budgets").delete().eq("category", category);
    return done();
  }
  const { error } = await sb
    .from("budgets")
    .upsert({ household_id: householdId, category, monthly_limit: Math.round(limit * 100) / 100 }, { onConflict: "household_id,category" });
  return error ? fail("Não foi possível salvar o orçamento.") : done();
}

export async function saveFixedIncome(kind: "salary" | "benefit", amount: number): Promise<Result> {
  if (kind !== "salary" && kind !== "benefit") return fail("Tipo inválido.");
  if (!(amount >= 0) || amount > 10_000_000) return fail("Informe um valor válido.");
  const { sb, householdId } = await getContext();
  const { error } = await sb.from("household_settings").upsert({ household_id: householdId, [kind]: Math.round(amount * 100) / 100, updated_at: new Date().toISOString() }, { onConflict: "household_id" });
  if (error) return fail("Não foi possível salvar.");
  return done();
}

export async function saveCategory(name: string, emoji: string): Promise<Result> {
  const n = capFirst(name.trim().slice(0, 30));
  const e = (emoji ?? "").trim();
  if (!n) return fail("Dê um nome para a categoria.");
  if (!e) return fail("Escolha um emoji.");
  if ((EXPENSE_CATEGORIES as readonly string[]).includes(n) || (INCOME_CATEGORIES as readonly string[]).includes(n)) return fail("Já existe uma categoria com esse nome.");
  const { sb, householdId } = await getContext();
  const { error } = await sb.from("categories").upsert({ household_id: householdId, name: n, emoji: e }, { onConflict: "household_id,name" });
  return error ? fail("Não foi possível salvar a categoria.") : done();
}

export async function deleteCategory(name: string): Promise<Result> {
  const { sb } = await getContext();
  await sb.from("categories").delete().eq("name", name);
  await sb.from("budgets").delete().eq("category", name);
  return done();
}

/** Tira a categoria da lista do Orçamento (limite 0 = oculta). Os lançamentos não mudam. */
export async function hideBudgetCategory(category: string): Promise<Result> {
  if (!category) return fail("Escolha uma categoria.");
  const { sb, householdId } = await getContext();
  const { error } = await sb.from("budgets").upsert({ household_id: householdId, category, monthly_limit: 0 }, { onConflict: "household_id,category" });
  return error ? fail("Não foi possível excluir a categoria.") : done();
}

export type GoalInput = { id?: string; name: string; emoji: string; target: number; monthly_plan: number };

export async function saveGoal(gl: GoalInput): Promise<Result> {
  const name = capFirst(gl.name.trim().slice(0, 60));
  if (!name) return fail("Dê um nome para o objetivo.");
  if (!(gl.target > 0) || gl.target > 100_000_000) return fail("Informe o valor da meta.");
  if (gl.monthly_plan < 0) return fail("O valor mensal não pode ser negativo.");
  const { sb, householdId } = await getContext();
  const row = { name, emoji: gl.emoji || "🎯", target: Math.round(gl.target * 100) / 100, monthly_plan: Math.round(gl.monthly_plan * 100) / 100 };
  const { error } = gl.id ? await sb.from("goals").update(row).eq("id", gl.id) : await sb.from("goals").insert({ ...row, household_id: householdId });
  return error ? fail("Não foi possível salvar.") : done();
}

export async function deleteGoal(id: string): Promise<Result> {
  const { sb } = await getContext();
  const { error } = await sb.from("goals").delete().eq("id", id);
  return error ? fail("Não foi possível excluir.") : done();
}

/** amount > 0 guarda; amount < 0 retira. */
export async function addDeposit(goalId: string, amount: number, paidBy: string | null, date: string): Promise<Result> {
  if (!amount || Math.abs(amount) > 100_000_000) return fail("Informe um valor maior que zero.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail("Data inválida.");
  const { sb, householdId } = await getContext();
  const { error } = await sb.from("goal_deposits").insert({ goal_id: goalId, household_id: householdId, amount: Math.round(amount * 100) / 100, date, paid_by: paidBy });
  return error ? fail("Não foi possível guardar.") : done();
}

export async function signOut() {
  const sb = await createClient();
  await sb.auth.signOut();
  redirect("/login");
}

// Lista de compras (compartilhada). Sem revalidar a página: quem usa já vê a mudança na hora e o outro celular atualiza em tempo real.
export type ShopItemInput = { id: string; name: string; price: number | null; checked: boolean };
export async function addShopItem(i: ShopItemInput): Promise<Result> {
  const name = capFirst(i.name.trim().slice(0, 60));
  if (!name) return fail("Escreva o item.");
  const { sb, householdId } = await getContext();
  const { error } = await sb.from("shopping_items").insert({ id: i.id, household_id: householdId, name, price: i.price && i.price > 0 ? i.price : null, checked: false });
  return error ? fail("Não foi possível salvar.") : { ok: true };
}
export async function setShopChecked(id: string, checked: boolean): Promise<Result> {
  const { sb } = await getContext();
  const { error } = await sb.from("shopping_items").update({ checked }).eq("id", id);
  return error ? fail("Não foi possível salvar.") : { ok: true };
}
export async function removeShopItem(id: string): Promise<Result> {
  const { sb } = await getContext();
  const { error } = await sb.from("shopping_items").delete().eq("id", id);
  return error ? fail("Não foi possível excluir.") : { ok: true };
}
export async function clearShopItems(onlyChecked = false): Promise<Result> {
  const { sb, householdId } = await getContext();
  let q = sb.from("shopping_items").delete().eq("household_id", householdId);
  if (onlyChecked) q = q.eq("checked", true);
  const { error } = await q;
  return error ? fail("Não foi possível limpar.") : { ok: true };
}
