# TALLPA ERP — Product Requirements Document (PRD Demo)

> **Versão:** 1.0 — Base do demo concluída (identidade visual Tallpa, clone do core NOXCOM)
> **Última atualização:** 2026-03-24
> **Status:** Base ✅ · Identidade Visual ✅ · Estoque UI 🔄 Em andamento · Financeiro 📋 Planejado · Seed de Dados 📋 Planejado · Deploy 📋 Planejado

---

## REGRA DE OURO

Este documento é a **memória oficial do produto demo**. Toda sessão de desenvolvimento deve começar lendo este arquivo. Nenhum código novo deve ser escrito sem validação contra as regras e padrões aqui documentados. Este é um **ambiente de demonstração comercial** — o código deve ser limpo, funcional e visualmente impecável, sem travas de segurança LGPD, sem dados reais de clientes.

---

## 1. Visão do Produto

O **Tallpa ERP Demo** é uma instância de demonstração comercial da plataforma de gestão desenvolvida pela Tallpa Solutions. Seu objetivo é ser apresentada a **leads e prospects** que querem conhecer o produto antes de contratar.

**Características do ambiente demo:**
- Acesso pré-configurado: login com `demo@tallpa.com.br` (campos pré-preenchidos na tela de login)
- Dados sintéticos gerados com `@faker-js/faker` cobrindo 90 dias de histórico orgânico
- Todos os módulos funcionais e navegáveis
- Sem travas de LGPD, sem audit log, sem consent management
- Identidade visual Tallpa Solutions (não NOXCOM)

**URL alvo do deploy:** `https://demo.tallpa.com.br`

---

## 2. Infraestrutura de Destino

| Camada | Serviço | Detalhe |
|---|---|---|
| **Frontend / Backend** | Vercel | Projeto separado do NOXCOM — `app-demo-tallpa` |
| **Banco de Dados e Auth** | Supabase | Projeto isolado `demo-tallpa` — NUNCA usar o DB de produção do NOXCOM |
| **DNS, Proxy e SSL/TLS** | Cloudflare | CNAME `demo` → `cname.vercel-dns.com` |
| **Registrar de Domínio** | Registro.br | Domínio `tallpa.com.br` |
| **Domínio Público** | `demo.tallpa.com.br` | URL de produção (sempre HTTPS) |

### Regras de Infraestrutura

- **Banco isolado:** As variáveis `NEXT_PUBLIC_SUPABASE_URL` e as chaves devem apontar EXCLUSIVAMENTE para o projeto Supabase `demo-tallpa` — jamais para o banco NOXCOM
- **`.env.local` nunca commitado:** O `.gitignore` já bloqueia — verificar antes de qualquer push
- **SQLs a aplicar (ordem obrigatória):**
  1. `database_schema.sql`
  2. `create_deal_activities_table.sql`
  3. `create_projects_table.sql`
  4. `create_inventory_tables.sql`
  5. `create_tech_capacities_table.sql`
  > ⚠️ NÃO aplicar `security_*.sql` — ambiente demo não usa LGPD/audit log

---

## 3. Stack Tecnológica (Imutável)

| Camada | Tecnologia | Versão |
|---|---|---|
| Framework | Next.js (App Router) | 16.1.6 |
| UI | React | 19.2.3 |
| Estilização | Tailwind CSS v4 | ^4 |
| Componentes | shadcn/ui + Base UI | ^4.0.6 / ^1.3.0 |
| Banco de Dados | Supabase (PostgreSQL) | ^2.99.1 |
| Auth | Supabase Auth via SSR | ^0.9.0 |
| Formulários | react-hook-form | ^7.71.2 |
| Validação | Zod v4 | ^4.3.6 |
| Drag & Drop | @dnd-kit/core + sortable | ^6.3.1 / ^10.0.0 |
| Notificações | sonner | ^2.0.7 |
| Ícones | lucide-react | ^0.577.0 |
| Linguagem | TypeScript | ^5 |

---

## 4. Identidade Visual Tallpa (CRÍTICO)

A identidade visual é **obrigatória** em todos os componentes. Nunca regredir para cores NOXCOM.

### Paleta de Cores

| Token CSS | Hex | Uso |
|---|---|---|
| `--background` | `#0A0C10` | Fundo principal de todas as páginas |
| `--card` | `#111318` | Cards, surfaces, sidebar, header |
| `--tallpa-cyan` | `#00C2FF` | Glow radial, item ativo na sidebar, anel de foco |
| `--primary` (electric blue) | `#3B82F6` | Botões primários, links, CTAs |
| `--foreground` | `#FFFFFF` | Títulos e texto principal |
| `--muted-foreground` | `#9CA3AF` | Texto secundário, labels, ícones inativos |
| `--border` | `rgba(255,255,255,0.08)` | Bordas glassmorphism |

### Fontes

- **Headings:** Geist Sans (`var(--font-geist)`) — pesos ExtraBold/Bold, tracking-widest para o logotipo
- **Body:** Inter (`var(--font-inter)`) — pesos Regular/Medium

### Padrão de Glassmorphism

```tsx
// Card padrão Tallpa
className="rounded-2xl border border-white/8 bg-[#111318]/70 backdrop-blur-xl"
style={{ boxShadow: "0 0 60px rgba(0,194,255,0.06), inset 0 1px 0 rgba(255,255,255,0.06)" }}

// Glow radial de fundo (auth layout)
background: "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(0,194,255,0.12) 0%, transparent 70%)"

// Botão primário com glow
className="bg-[#3B82F6] shadow-[0_0_24px_rgba(59,130,246,0.4)] hover:shadow-[0_0_32px_rgba(59,130,246,0.6)]"
```

### Logo

O logo Tallpa é composto por:
1. Ícone hexagonal com gradiente `linear-gradient(135deg, #00C2FF 0%, #3B82F6 100%)` + glow `rgba(0,194,255,0.4)`
2. Texto "TALLPA" em Geist ExtraBold, tracking-widest, branco
3. Subtítulo "Solutions" em `#00C2FF`, uppercase, tracking `0.25em`

---

## 5. Regras de Desenvolvimento (CRÍTICO)

### REGRA 1 — Zod v4
**PROIBIDO** `z.coerce.number()`. Sempre usar `z.number()` com `parseFloat` manual no `onChange` do Controller.

### REGRA 2 — Lifecycle de Sheets e Dialogs
**OBRIGATÓRIO** `form.reset()` + `form.clearErrors()` ao fechar/abrir qualquer sheet ou dialog com formulário.

### REGRA 3 — Input Sync
Sempre usar `{...field}` (spread do Controller) nos inputs em modo de edição para garantir sincronismo com react-hook-form.

### REGRA 4 — DragOverlay
O componente `DragOverlay` deve ficar FORA de qualquer `overflow-x-auto`, porém DENTRO do `DndContext` pai.

### REGRA 5 — Sheets/Dialogs fora de loops
`DealDetailsSheet`, `PhaseDetailsSheet` e similares devem ser instanciados no componente PAI — nunca dentro de `.map()` ou loops de renderização.

### REGRA 6 — Server Actions
Toda Server Action deve usar `safeParse` (Zod) + `cleanEmptyStrings()` antes de qualquer INSERT/UPDATE no banco.

### REGRA 7 — Timezone
**PROIBIDO** `toISOString()` para construir timestamps locais — causa salto de fuso horário (UTC). Usar `format(date, "yyyy-MM-dd'T'HH:mm:ss")` do `date-fns`.

### REGRA 8 — Identidade Visual
**PROIBIDO** reintroduzir cores, logos ou textos NOXCOM no app demo. Toda nova tela deve seguir o padrão glassmorphism/dark da seção 4.

### REGRA GIT — Validação antes do commit

```bash
npm run build
# Deve terminar com: ✓ Compiled successfully
# Corrigir qualquer erro TypeScript antes de commitar
```

---

## 6. Arquitetura de Pastas

```
/
├── PRD.md                          # Este documento — fonte da verdade do demo
├── README.md
├── package.json                    # name: "app-demo-tallpa"
├── next.config.ts
├── tsconfig.json
├── components.json
│
├── /public
│   └── *.svg                       # Assets estáticos (sem logo NOXCOM)
│
├── (raiz) — migrations SQL (documentação, não rodar security_*.sql)
│   ├── database_schema.sql
│   ├── create_deal_activities_table.sql
│   ├── create_projects_table.sql
│   ├── create_inventory_tables.sql
│   └── create_tech_capacities_table.sql
│
└── /src
    ├── middleware.ts
    │
    ├── /app
    │   ├── layout.tsx              # Geist + Inter · metadata "Tallpa | ERP Demo" · Toaster dark
    │   ├── globals.css             # Paleta dark Tallpa (tokens :root)
    │   │
    │   ├── /(auth)
    │   │   ├── layout.tsx          # Fundo #050505 + glow radial cyan
    │   │   └── /login
    │   │       ├── page.tsx        # Card glassmorphism + logo TALLPA
    │   │       ├── LoginForm.tsx   # "use client" — react-hook-form + defaultValues pré-preenchidos
    │   │       └── actions.ts      # signIn + redirect por role (inalterado)
    │   │
    │   ├── /(painel)
    │   │   ├── layout.tsx          # Guard: não-autenticado → /login
    │   │   ├── page.tsx            # Dashboard Hub
    │   │   ├── /crm/page.tsx
    │   │   ├── /obras/page.tsx + /[id]/page.tsx
    │   │   ├── /agendamento/page.tsx
    │   │   ├── /estoque/page.tsx   # 🔄 Remover placeholder → EstoqueShell
    │   │   ├── /financeiro/page.tsx # 📋 Remover placeholder → FinanceShell
    │   │   └── /configuracoes/equipe/page.tsx
    │   │
    │   └── /(mobile)
    │       └── /agenda/page.tsx
    │
    ├── /components
    │   ├── /layout
    │   │   ├── Header.tsx          # ✅ Glassmorphism backdrop-blur + avatar cyan→blue
    │   │   └── Sidebar.tsx         # ✅ Logo TALLPA hexagonal + item ativo border-l cyan
    │   └── /ui
    │
    └── /modules
        ├── /crm        ✅ Completo
        ├── /projects   ✅ Completo
        ├── /fsm        ✅ Completo
        ├── /agenda     ✅ Completo
        ├── /mobile     ✅ Completo
        ├── /team       ✅ Completo
        ├── /inventory  🔄 Backend pronto — UI pendente (ver Fase 6)
        └── /finance    📋 Tudo pendente (ver Fase 7)
```

---

## 7. Status dos Módulos

| Módulo | Rota | Role(s) | Status | Observação |
|---|---|---|---|---|
| Dashboard Hub | `/` | todos | ✅ Completo | 6 cards filtrados por role |
| CRM | `/crm` | gestor, comercial | ✅ Completo | Kanban DnD + Perfil 360° |
| Obras | `/obras` | gestor, engenharia | ✅ Completo | Grid + Fases + FSM |
| Agenda | `/agendamento` | gestor, engenharia | ✅ Completo | DnD multi-técnico multi-dia |
| PWA Técnico | `/agenda` (mobile) | tecnico | ✅ Completo | Máquina de estados iOS |
| Equipe | `/configuracoes/equipe` | gestor, engenharia | ✅ Completo | CRUD com roles |
| **Estoque** | `/estoque` | gestor, almoxarifado | 🔄 Pendente | Backend/DB prontos — falta UI |
| **Financeiro** | `/financeiro` | gestor, financeiro | 📋 Pendente | Tudo a construir |

---

## 8. Fase 6 — Estoque UI (Próxima a Implementar)

O backend está 100% pronto. Falta apenas a camada de UI.

### Arquivos existentes (não mexer)
- `src/modules/inventory/schemas.ts` — Zod schemas, interfaces, enums
- `src/modules/inventory/actions.ts` — createProduct, createStockLocation, registerStockMovement

### Arquivos a criar

**`src/modules/inventory/queries.ts`**
```typescript
getProducts()        // produtos ativos
getStockLocations()  // todos os locais
getStockBalance()    // saldo atual: JOIN products + inventory_stock + stock_locations
getStockMovements()  // log paginado: JOIN com product name + location names
```

**Componentes em `src/modules/inventory/`:**

| Componente | Responsabilidade |
|---|---|
| `EstoqueShell.tsx` | Container com abas: Produtos / Saldo / Movimentações / Locais |
| `ProductsTab.tsx` | Tabela CRUD de produtos com CreateProductDialog |
| `StockBalanceTab.tsx` | Grid de saldo por localização + badge de alerta se `qty < min_stock` |
| `MovementsTab.tsx` | Lista de movimentações + RegisterMovementDialog |
| `LocationsTab.tsx` | Gestão de localizações (warehouse + van técnico) |

**`src/app/(painel)/estoque/page.tsx`** — Remover placeholder, carregar dados, renderizar `<EstoqueShell />`

### Regras específicas
- Aplicar glassmorphism Tallpa em todos os cards de saldo
- Badge de alerta vermelho/âmbar quando `quantity < min_stock`
- Usar `CRMTabs.tsx` como referência de padrão de abas

---

## 9. Fase 7 — Financeiro (A Construir do Zero)

O banco já tem a tabela `financial_transactions`. Tudo mais precisa ser criado.

### Arquivos a criar

**`src/modules/finance/schemas.ts`**
```typescript
FINANCIAL_TYPES    = ["conta_pagar", "conta_receber"]
FINANCIAL_STATUSES = ["pendente", "pago", "recebido", "atrasado", "cancelado"]
PAYMENT_METHODS    = ["pix", "boleto", "transferencia", "dinheiro", "cartao"]

interface FinancialTransaction { id, project_id, company_id, type, status,
  description, amount, due_date, paid_at, payment_method, supplier_name,
  receipt_url, notes, created_by, created_at }

createTransactionSchema  // Zod
updateTransactionSchema  // Zod
```

**`src/modules/finance/actions.ts`**
```typescript
createTransaction(data)    // guards: gestor, financeiro
updateTransaction(id, data)
markAsPaid(id, paid_at)   // status: pendente → pago/recebido + data de pagamento
deleteTransaction(id)     // cancela (status='cancelado')
```
Todas com `safeParse` + `cleanEmptyStrings()` + guards RBAC.

**`src/modules/finance/queries.ts`**
```typescript
getTransactions(filters?)    // lista paginável com filtros: tipo, status, data
getTransactionSummary()      // KPIs: total a receber, total a pagar, saldo projetado
getDreByProject(projectId?)  // DRE por obra
```

**Componentes em `src/modules/finance/`:**

| Componente | Responsabilidade |
|---|---|
| `FinanceShell.tsx` | Container com abas: Lançamentos / DRE por Obra / Resumo |
| `SummaryCards.tsx` | 3 KPI cards glassmorphism: A Receber / A Pagar / Saldo Projetado |
| `TransactionsTab.tsx` | Tabela de lançamentos + filtros + CreateTransactionDialog + UpdateStatusDialog |
| `DreTab.tsx` | DRE simplificado por obra com cálculo server-side |

### Lógica do DRE por Obra
```
Receita        = deals.value (via project → deal)
Custo Material = SUM(stock_movements WHERE type='consumption' AND os.project_id = X)
Custo Op.      = SUM(project_phases.estimated_cost WHERE project_id = X)
Margem Bruta   = Receita - Custo Material - Custo Op.
```

---

## 10. Fase 8 — Seed de Dados Demo

**NÃO criar `seed_demo.sql`** — o seed será um script TypeScript com `@faker-js/faker`.

**Arquivo a criar:** `scripts/seed-demo.ts`

Cobertura (90 dias de histórico orgânico com picos e vales):
- 5–8 empresas / clientes fictícios
- 10–15 deals distribuídos em todos os estágios do pipeline
- 3–5 projetos/obras com fases em estados variados
- 4–5 técnicos com capacidades geradas (últimos 30 + próximos 30 dias)
- 15–20 ordens de serviço em estágios diferentes
- 10 produtos no catálogo (roteadores, switches, cabos, conectores, câmeras)
- 2 localizações de estoque (Almoxarifado Central + Van Técnico 1)
- Movimentações de estoque: entradas + transferências + consumos
- 10–15 lançamentos financeiros (mix de contas a pagar/receber, variados status)

---

## 11. Deploy Final

### Checklist antes do deploy

- [ ] `npm run build` passa sem erros TypeScript
- [ ] `.env.local` NÃO está no repositório (`git status` limpo de secrets)
- [ ] Supabase `demo-tallpa`: todos os SQLs aplicados (exceto `security_*.sql`)
- [ ] Usuário `demo@tallpa.com.br` criado no Auth + profile `role='gestor'`
- [ ] Todos os módulos navegáveis com dados demo

### Passos

```bash
# 1. Push para GitHub
git remote add origin https://github.com/tallpa/app-demo-tallpa.git
git push -u origin main

# 2. Vercel — importar repo, adicionar env vars:
#    NEXT_PUBLIC_SUPABASE_URL
#    NEXT_PUBLIC_SUPABASE_ANON_KEY
#    SUPABASE_SERVICE_ROLE_KEY

# 3. Cloudflare DNS
#    CNAME demo → cname.vercel-dns.com

# 4. Supabase Auth — URL Configuration
#    Site URL: https://demo.tallpa.com.br
#    Redirect URLs: https://demo.tallpa.com.br/**
```

---

## 12. Histórico de Versões

| Versão | Data | Descrição |
|---|---|---|
| 1.0 | 2026-03-24 | Base criada via rsync do core NOXCOM + identidade visual Tallpa aplicada |
