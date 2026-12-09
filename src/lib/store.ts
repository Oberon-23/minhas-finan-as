// Armazenamento em memória com dados de exemplo (versão só de layout).
// A API imita um cliente de banco (from/select/eq/insert...), então depois dá para trocar por um banco de verdade.
// Os dados voltam ao exemplo quando o servidor reinicia.
type Row = Record<string, any>;
type Db = Record<string, Row[]>;

export const ME_ID = "u-breno";
const BRENO = ME_ID;
const ERICKA = "u-ericka";
const HH = "hh-1";

function seed(): Db {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const key = (back: number) => {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  };
  const fac = [1.08, 1, 1.1, 0.95, 1.05, 0.9]; // do mês atual para trás
  const base: [string, string, number, string, number][] = [
    ["Moradia", "Aluguel", 1500, BRENO, 5],
    ["Moradia", "Condomínio", 380, BRENO, 6],
    ["Mercado", "Mercado da semana", 150, ERICKA, 3],
    ["Mercado", "Mercado da semana", 130, BRENO, 10],
    ["Mercado", "Mercado da semana", 140, ERICKA, 17],
    ["Alimentação fora", "Pizza", 70, BRENO, 8],
    ["Alimentação fora", "iFood", 75, ERICKA, 14],
    ["Alimentação fora", "Lanche", 65, BRENO, 21],
    ["Contas da casa", "Luz", 168, ERICKA, 12],
    ["Celular e internet", "Internet", 99, BRENO, 10],
    ["Assinaturas", "Claude", 110, BRENO, 8],
    ["Academia", "Academia", 110, ERICKA, 9],
    ["Transporte", "Uber", 40, BRENO, 11],
    ["Transporte", "Gasolina", 120, ERICKA, 15],
    ["Lazer", "Cinema", 80, ERICKA, 19],
    ["Saúde", "Farmácia", 70, ERICKA, 22],
  ];
  const transactions: Row[] = [];
  let n = 1;
  for (let back = 5; back >= 0; back--) {
    const k = key(back);
    const last = new Date(Number(k.slice(0, 4)), Number(k.slice(5)), 0).getDate();
    const add = (kind: string, category: string, description: string, amount: number, paid_by: string, day: number) => {
      const date = `${k}-${pad(Math.min(day, last))}`;
      if (date > `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`) return;
      transactions.push({ id: `t${n++}`, household_id: HH, kind, amount, category, description, date, paid_by, created_by: paid_by, created_at: `${date}T12:00:00Z` });
    };
    base.forEach(([c, d, v, p, day]) => add("expense", c, d, ["Moradia", "Celular e internet", "Assinaturas", "Academia"].includes(c) ? v : Math.round(v * fac[back]), p, day));
  }
  const bill = (id: string, name: string, amount: number, due_day: number, cadence: string, annual_month: number | null, category: string) => ({
    id, household_id: HH, name, amount, due_day, cadence, annual_month, category, active: true, created_at: "2026-01-01T00:00:00Z",
  });
  const curMonth = key(0);
  const goals = [
    { id: "g1", household_id: HH, name: "Reserva de emergência", emoji: "🛟", target: 15000, monthly_plan: 600, created_at: "2026-01-01T00:00:00Z" },
    { id: "g2", household_id: HH, name: "Viagem de férias", emoji: "✈️", target: 6000, monthly_plan: 300, created_at: "2026-01-01T00:00:00Z" },
    { id: "g3", household_id: HH, name: "Móveis da casa", emoji: "🛋️", target: 4000, monthly_plan: 250, created_at: "2026-01-01T00:00:00Z" },
  ];
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const goal_deposits: Row[] = [];
  let di = 1;
  for (let back = 5; back >= 0; back--) {
    const date = `${key(back)}-06`;
    if (date > today) continue;
    goals.forEach((gl, gi) => {
      [BRENO, ERICKA].forEach((who, wi) => {
        const amount = Math.round((gl.monthly_plan / 2) * (back % 3 === 0 && wi === 1 ? 0.6 : 1));
        goal_deposits.push({ id: `d${di++}`, goal_id: gl.id, household_id: HH, amount: amount + gi * 0, date, paid_by: who, created_at: `${date}T12:00:00Z` });
      });
    });
  }
  return {
    goals,
    goal_deposits,
    households: [{ id: HH, name: "Nossa casa", created_at: "2026-01-01T00:00:00Z" }],
    profiles: [
      { id: BRENO, household_id: HH, name: "Breno", created_at: "2026-01-01T00:00:00Z" },
      { id: ERICKA, household_id: HH, name: "Éricka", created_at: "2026-01-02T00:00:00Z" },
    ],
    transactions,
    bills: [
      bill("b1", "Aluguel / parcela do apartamento", 1500, 5, "monthly", null, "Moradia"),
      bill("b2", "Condomínio", 380, 10, "monthly", null, "Moradia"),
      bill("b3", "IPTU", 0, 10, "annual", 1, "Moradia"),
      bill("b4", "Água", 92, 15, "monthly", null, "Contas da casa"),
      bill("b5", "Luz", 168, 15, "monthly", null, "Contas da casa"),
      bill("b6", "Gás", 0, 20, "monthly", null, "Contas da casa"),
      bill("b7", "Internet", 99, 10, "monthly", null, "Celular e internet"),
    ],
    bill_payments: ["b1", "b2"].map((bill_id, i) => ({ id: `p${i}`, bill_id, household_id: HH, month: curMonth, transaction_id: null, paid_at: new Date().toISOString() })),
    categories: [],
    fixed_income: [
      { household_id: HH, kind: "salary", amount: 8500 },
      { household_id: HH, kind: "benefit", amount: 0 },
    ],
    budgets: [
      { household_id: HH, category: "Mercado", monthly_limit: 500 },
      { household_id: HH, category: "Alimentação fora", monthly_limit: 200 },
      { household_id: HH, category: "Transporte", monthly_limit: 150 },
    ],
  };
}

const g = globalThis as unknown as { __demoDb?: Db; __uid?: number };
const db = () => (g.__demoDb ??= seed());
const uid = () => `x${(g.__uid = (g.__uid ?? 1000) + 1)}`;

type Result<T> = { data: T | null; error: null | { message: string }; count?: number | null };

class Query<T = any[]> implements PromiseLike<Result<T>> {
  private op: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private filters: ((r: Row) => boolean)[] = [];
  private orders: { col: string; asc: boolean }[] = [];
  private lim: number | null = null;
  private payload: Row | Row[] | null = null;
  private returning = false;
  private head = false;
  private wantCount = false;
  private one: "single" | "maybe" | null = null;
  private conflict: string[] = [];

  constructor(private table: string) {}

  select(_cols?: string, opts?: { count?: string; head?: boolean }) {
    if (this.op === "select") {
      this.wantCount = !!opts?.count;
      this.head = !!opts?.head;
    } else this.returning = true;
    return this;
  }
  insert(p: Row | Row[]) { this.op = "insert"; this.payload = p; return this; }
  update(p: Row) { this.op = "update"; this.payload = p; return this; }
  delete() { this.op = "delete"; return this; }
  upsert(p: Row | Row[], opts?: { onConflict?: string }) { this.op = "upsert"; this.payload = p; this.conflict = (opts?.onConflict ?? "id").split(","); return this; }
  eq(c: string, v: any) { this.filters.push((r) => r[c] === v); return this; }
  gte(c: string, v: any) { this.filters.push((r) => r[c] >= v); return this; }
  lte(c: string, v: any) { this.filters.push((r) => r[c] <= v); return this; }
  order(col: string, o?: { ascending?: boolean }) { this.orders.push({ col, asc: o?.ascending !== false }); return this; }
  limit(n: number) { this.lim = n; return this; }
  single() { this.one = "single"; return this as unknown as Query<any>; }
  maybeSingle() { this.one = "maybe"; return this as unknown as Query<any>; }

  private run(): Result<any> {
    const rows = (db()[this.table] ??= []);
    const match = (r: Row) => this.filters.every((f) => f(r));
    const out = (list: Row[]): Result<any> => {
      if (this.one) {
        if (list.length === 0) return this.one === "single" ? { data: null, error: { message: "not found" } } : { data: null, error: null };
        return { data: { ...list[0] }, error: null };
      }
      return { data: list.map((r) => ({ ...r })), error: null };
    };

    if (this.op === "select") {
      let list = rows.filter(match);
      for (const o of [...this.orders].reverse()) {
        list = [...list].sort((a, b) => (a[o.col] > b[o.col] ? 1 : a[o.col] < b[o.col] ? -1 : 0) * (o.asc ? 1 : -1));
      }
      if (this.lim !== null) list = list.slice(0, this.lim);
      if (this.head) return { data: null, error: null, count: list.length };
      const r = out(list);
      if (this.wantCount) r.count = list.length;
      return r;
    }
    if (this.op === "insert" || this.op === "upsert") {
      const defaults: Row = this.table === "bills" ? { active: true } : {};
      const items = (Array.isArray(this.payload) ? this.payload : [this.payload!]).map((p) => ({
        id: uid(),
        created_at: new Date().toISOString(),
        ...defaults,
        ...p,
      }));
      const created: Row[] = [];
      for (const it of items) {
        if (this.op === "upsert") {
          const hit = rows.find((r) => this.conflict.every((c) => r[c] === it[c]));
          if (hit) { Object.assign(hit, it, { id: hit.id }); created.push(hit); continue; }
        }
        rows.push(it);
        created.push(it);
      }
      return this.returning ? out(created) : { data: null, error: null };
    }
    if (this.op === "update") {
      const hit = rows.filter(match);
      hit.forEach((r) => Object.assign(r, this.payload));
      return this.returning ? out(hit) : { data: null, error: null };
    }
    // delete (com cascata simples)
    const dead = rows.filter(match);
    db()[this.table] = rows.filter((r) => !dead.includes(r));
    if (this.table === "bills") db().bill_payments = db().bill_payments.filter((p) => !dead.some((b) => b.id === p.bill_id));
    if (this.table === "goals") db().goal_deposits = db().goal_deposits.filter((d) => !dead.some((x) => x.id === d.goal_id));
    if (this.table === "transactions") db().bill_payments.forEach((p) => { if (dead.some((t) => t.id === p.transaction_id)) p.transaction_id = null; });
    return { data: null, error: null };
  }

  then<A = Result<T>, B = never>(ok?: ((v: Result<T>) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return Promise.resolve().then(() => this.run() as Result<T>).then(ok, bad);
  }
}

export const store = { from: (table: string) => new Query(table) };
