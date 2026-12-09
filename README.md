# 🏡 Casal Finanças

App de gastos **só para o casal** (PWA: instala na tela inicial do celular).
Next.js 15 + Supabase (login e banco). Sem IA, sem chaves extras, sem bot.

## O que tem
- **Resumo do mês (painel dinâmico)**: filtro Casal/Breno/Éricka, rosca de gastos por categoria (clique para ver os lançamentos daquela categoria), barras dos últimos 6 meses, variação contra o mês anterior, quem repassa quanto para dividir meio a meio, contas a pagar e alertas de orçamento.
- **Modo escuro** (botão 🌙) e **menu lateral** no computador; no celular, barra inferior.
- **Lançamentos**: despesas e receitas (salários entram como receita), com quem pagou. Editar/excluir.
- **Atalho de texto**: digite `mercado 85,90 ontem` e o formulário se preenche (regras simples no próprio navegador, sem IA).
- **Contas da casa**: aluguel, condomínio, IPTU (anual), água, luz, gás, internet. Vencimento, "marcar como paga" (gera a despesa sozinho), atrasadas em vermelho.
- **Orçamento**: limite por categoria com barra de progresso e alerta a partir de 80%.
- **Privacidade**: só os e-mails da lista conseguem criar conta (bloqueado no banco) e todos os dados têm RLS.

## Modo demonstração (sem Supabase)
Sem as variáveis `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`, o app abre **sem login** com dados de exemplo em memória (voltam ao padrão quando o servidor reinicia). Serve para montar o layout antes de ligar o banco. Ao definir as duas variáveis, ele passa a usar o Supabase de verdade, com login.

## Colocando no ar (≈15 min)

1. **Supabase**: crie um projeto grátis em supabase.com.
2. **Banco**: abra `SQL Editor`, cole `supabase/schema.sql` **depois de trocar os dois e-mails** no começo do arquivo, e rode.
3. **Login**: em `Authentication → Providers → Email`, desative "Confirm email" (mais simples para 2 pessoas).
4. **Chaves**: em `Project Settings → API`, copie a URL e a `anon key`.
5. **Local**:
   ```bash
   cp .env.example .env.local   # preencha as duas chaves do Supabase
   npm install
   npm run dev                  # http://localhost:3000
   ```
6. **Criar as contas**: em `/login`, "Primeiro acesso? Criar conta" (cada um com o seu e-mail).
   Depois, em `Authentication → Sign In / Providers`, **desligue "Allow new users to sign up"**. Cinto e suspensório.
7. **Deploy**: suba no GitHub, importe na Vercel e coloque as mesmas variáveis de ambiente.
8. **No celular**: abra o site → "Adicionar à tela inicial" (Android: menu ⋮; iPhone: Compartilhar).

## Testes
`npm test` (interpretador de texto) · `npm run typecheck` · `npm run build`

## Estrutura
```
supabase/schema.sql          tabelas, trigger de e-mails permitidos, RLS
src/middleware.ts            tudo exige login
src/app/actions.ts           gravar/editar/pagar (server actions)
src/app/(app)/*              resumo, lançamentos, contas, orçamento
src/lib/parse.ts             interpretador local (+ parse.test.ts)
```

## Ideias futuras
- Notificações de vencimento; importar extrato (CSV/OFX); gastos parcelados e cartão de crédito.
