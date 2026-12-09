"use client";
import { useState, type InputHTMLAttributes } from "react";
import { capFirst, maskMoney, moneyFromNumber } from "@/lib/format";

type Base = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "type">;

/** Campo de dinheiro: formata como R$ enquanto digita. Use `value`/`onChange` (controlado) ou `name`/`defaultValue` (formulário). */
export function MoneyInput({ value, onChange, defaultValue, ...rest }: Base & { value?: string; onChange?: (v: string) => void; defaultValue?: number | null }) {
  const [own, setOwn] = useState(moneyFromNumber(defaultValue));
  const shown = value !== undefined ? maskMoney(value) : own;
  return (
    <input
      {...rest}
      inputMode="numeric"
      autoComplete="off"
      placeholder={rest.placeholder ?? "R$ 0,00"}
      value={shown}
      onChange={(e) => {
        const m = maskMoney(e.target.value);
        if (value === undefined) setOwn(m);
        onChange?.(m);
      }}
    />
  );
}

/** Campo de texto que sempre começa com letra maiúscula. */
export function CapInput({ value, onChange, defaultValue, ...rest }: Base & { value?: string; onChange?: (v: string) => void; defaultValue?: string }) {
  const [own, setOwn] = useState(capFirst(defaultValue ?? ""));
  const shown = value !== undefined ? capFirst(value) : own;
  return (
    <input
      {...rest}
      autoCapitalize="sentences"
      value={shown}
      onChange={(e) => {
        const v = capFirst(e.target.value);
        if (value === undefined) setOwn(v);
        onChange?.(v);
      }}
    />
  );
}
