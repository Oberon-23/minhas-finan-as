# 🏡 Casal Finanças — versão só de layout

App de gastos para o casal (PWA), em Next.js 15 + Tailwind.
Esta versão é **só o layout**: sem login e sem banco. Os dados são de exemplo, ficam em memória
(`src/lib/store.ts`) e voltam ao padrão quando o servidor reinicia.

## Telas
- **Resumo**: filtro Casal/Breno/Éricka, rosca por categoria (clicável), barras dos últimos 6 meses, variação contra o mês anterior, repasse para dividir meio a meio, contas a pagar e alertas de orçamento.
- **Lançamentos**: despesas e receitas, com quem pagou. Editar/excluir. Atalho de texto (`mercado 85,90 ontem`).
- **Contas da casa**: vencimentos, "marcar como paga", mensais e anuais.
- **Orçamento**: limite por categoria com barra de progresso.
- Modo escuro, menu lateral no computador e barra inferior no celular.

## Rodar
```bash
npm install
npm run dev      # http://localhost:3000
npm test         # interpretador do atalho de texto
npm run build
```

## Estrutura
```
src/app/(app)/*     telas
src/app/actions.ts  gravar/editar/pagar (server actions)
src/lib/store.ts    dados de exemplo em memória (API parecida com a de um banco)
src/lib/parse.ts    interpretador do atalho de texto (+ parse.test.ts)
src/components/*    painel, gráficos, formulários
```

## Versão completa (Supabase + login)
O login restrito a dois e-mails, o schema SQL (`supabase/schema.sql`) e a integração com o Supabase
estão no histórico do Git, no commit `8066485`:
```bash
git checkout 8066485   # para ver/usar a versão com Supabase
```
