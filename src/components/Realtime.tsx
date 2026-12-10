"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const TABLES = ["transactions", "bills", "bill_payments", "goals", "goal_deposits", "shopping_items", "household_settings", "categories", "budgets"];

/** Quando o outro celular muda algo, esta tela atualiza sozinha. */
export default function Realtime() {
  const router = useRouter();
  useEffect(() => {
    const sb = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const bump = () => { clearTimeout(timer); timer = setTimeout(() => router.refresh(), 500); };
    const ch = TABLES.reduce((c, t) => c.on("postgres_changes", { event: "*", schema: "public", table: t }, bump), sb.channel("casa"));
    ch.subscribe();
    const onVisible = () => { if (document.visibilityState === "visible") bump(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", onVisible); sb.removeChannel(ch); };
  }, [router]);
  return null;
}
