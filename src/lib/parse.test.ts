import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEntry, parseAmount } from "./parse.ts";

const now = new Date(2026, 11, 9); // 9/dez/2026

test("valores", () => {
  assert.equal(parseAmount("85,90"), 85.9);
  assert.equal(parseAmount("1.250,50"), 1250.5);
  assert.equal(parseAmount("1.250"), 1250);
  assert.equal(parseAmount("85.90"), 85.9);
  assert.equal(parseAmount("R$ 12"), 12);
});

test("mercado ontem", () => {
  const e = parseEntry("mercado 85,90 ontem", now);
  assert.equal(e.amount, 85.9);
  assert.equal(e.category, "Mercado");
  assert.equal(e.date, "2026-12-08");
  assert.equal(e.kind, "expense");
});

test("salário é receita", () => {
  const e = parseEntry("recebi salário 3.200,00 dia 5", now);
  assert.equal(e.kind, "income");
  assert.equal(e.amount, 3200);
  assert.equal(e.date, "2026-12-05");
  assert.equal(e.category, "Salário");
});

test("data dd/mm e assinatura", () => {
  const e = parseEntry("Claude 110 12/11", now);
  assert.equal(e.amount, 110);
  assert.equal(e.date, "2026-11-12");
  assert.equal(e.category, "Assinaturas");
});

test("sem valor", () => {
  assert.equal(parseEntry("uber", now).amount, null);
});
