# NOXCOM ERP — Product Requirements Document (PRD)

> **Versão:** 7.7 — Sprint 2 LGPD concluído (audit log, consentimento, página suporte, DSAR)
> **Última atualização:** 2026-03-23
> **Status:** Fases 1–5.4 ✅ Concluídas · Refinamento RBAC + Dashboard ✅ Concluído · Fase 6 (Estoque e Almoxarifado) 🔄 Em andamento · Fase 7 (Financeiro) 📋 Planejada · Fase 8 (Portal do Cliente) 📋 Planejada · Sistema em Produção 🟢

---

## REGRA DE OURO

Este documento é a **memória oficial do produto e da infraestrutura**. Toda sessão de desenvolvimento deve começar lendo este arquivo. Nenhum código novo deve ser escrito sem validação contra as regras e padrões aqui documentados. O desenvolvimento é **estritamente modular e iterativo**. Aguarde o comando do Diretor de Produto sobre qual módulo iniciar.

---

## 1. Visão do Produto

Construir do zero um sistema completo de **CRM, ERP e FSM (Field Service Management)** para a NOXCOM — empresa especializada em fibra óptica, CFTV, Wi-Fi e infraestrutura de redes. O sistema deve atender gestores, técnicos de campo e clientes finais em uma única plataforma integrada.

**O sistema está online e operante em produção no domínio:** `https://noxcom.tallpa.com.br`

---

## 2. Infraestrutura de Produção (Imutável — Proibido Alterar)

Esta arquitetura está ativa em produção. **É terminantemente proibido sugerir mudanças que quebrem essa arquitetura ou apagar configurações em uso.**

| Camada | Serviço | Detalhe |
|---|---|---|
| **Frontend / Backend** | Vercel | Hospedagem do Next.js com CI/CD automático via GitHub |
| **Banco de Dados, Auth e Storage** | Supabase | PostgreSQL, Supabase Auth SSR, Supabase Storage |
| **DNS, Proxy e SSL/TLS** | Cloudflare | Gerenciamento de DNS, proxy reverso e certificado SSL |
| **Registrar de Domínio** | Registro.br | Provedor oficial do domínio `tallpa.com.br` |
| **Domínio Público** | `noxcom.tallpa.com.br` | URL de produção (sempre HTTPS) |

### Fluxo de Requisição em Produção

```
Usuário → Cloudflare (DNS + SSL + Proxy) → Vercel (Next.js) → Supabase (PostgreSQL + Auth)
```

### Regras de Infraestrutura

- **HTTPS obrigatório:** Todas as URLs de callback de autenticação, redirect URLs no Supabase e Site URL devem usar `https://noxcom.tallpa.com.br`
- **Variáveis de ambiente:** Configuradas na Vercel (Production/Preview/Development). Não são commitadas no repositório — somente `.env.local` para desenvolvimento local (no `.gitignore`)
- **CI/CD:** Todo push na branch `main` dispara deploy automático na Vercel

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
| Storage | Supabase Storage | — |
| Formulários | react-hook-form | ^7.71.2 |
| Validação | Zod v4 | ^4.3.6 |
| Drag & Drop | @dnd-kit/core + sortable | ^6.3.1 / ^10.0.0 |
| Notificações | sonner | ^2.0.7 |
| Ícones | lucide-react | ^0.577.0 |
| Linguagem | TypeScript | ^5 |

---

## 4. Regras de Desenvolvimento e Workflow de Git (CRÍTICO)

Estas regras são **obrigatórias** para todo desenvolvedor e para o Claude Code. Seu objetivo é garantir a estabilidade do deploy em produção.

### REGRA GIT 1 — Feature Branches: Nunca codar diretamente na `main`

Toda nova fase, funcionalidade ou correção **deve** ser desenvolvida em uma branch dedicada:

```bash
# Padrão de nomenclatura:
git checkout -b feature/fase-6-estoque    # nova fase
git checkout -b fix/nome-do-erro          # correção de bug
git checkout -b chore/atualiza-dependencias  # tarefa de manutenção
```

A branch `main` é **protegida** — recebe código apenas via Pull Request ou merge deliberado após aprovação do Diretor de Produto (Jhoni).

### REGRA GIT 2 — Validação Local Obrigatória antes do Commit

Antes de qualquer commit, é **obrigatório** rodar o build local e confirmar que passa sem erros:

```bash
npm run build
# Deve terminar com: ✓ Compiled successfully
# Qualquer erro de TypeScript ou ESLint deve ser corrigido antes do commit
```

O `npm run dev` mascara erros de tipagem que o TypeScript strict mode do build detecta. Nunca confiar apenas no `dev` para validar o código.

### REGRA GIT 3 — Política de Push (CRÍTICO)

| Ação | Responsável | Motivo |
|---|---|---|
| `git add` | Claude Code ✅ | Seguro — apenas staged files |
| `git commit` | Claude Code ✅ | Seguro — apenas local |
| `git push` | **Jhoni (humano) EXCLUSIVAMENTE** | Evita bloqueios de permissão "Hobby teams" na Vercel e garante controle deliberado do deploy |

**O Claude Code nunca deve executar `git push` por conta própria, mesmo que solicitado de forma implícita.** Ao finalizar um conjunto de correções, o Claude deve informar que o commit está pronto e aguardar o `git push` manual do Jhoni.

---

## 5. Arquitetura de Pastas — Estrutura Real do Projeto

Esta é a estrutura **atual e real** do repositório (auditada em 2026-03-20). Manter esta organização nas fases futuras é obrigatório.

```
/
├── PRD.md                          # Este documento — fonte da verdade
├── README.md                       # Documentação pública do repositório
├── package.json                    # Dependências e scripts npm
├── next.config.ts                  # Configuração do Next.js
├── tsconfig.json                   # Configuração TypeScript strict
├── components.json                 # Configuração shadcn/ui
├── eslint.config.mjs               # Regras ESLint
├── postcss.config.mjs              # Configuração PostCSS / Tailwind
│
├── /public                         # Arquivos estáticos servidos na raiz
│   ├── logo-noxcom.png             # Logo oficial da NOXCOM
│   └── *.svg                       # Ícones e assets estáticos
│
├── (raiz do projeto)               # Migrations SQL históricas (documentação)
│   ├── database_schema.sql         # Schema base completo (Fase 1) — parcialmente aplicado ⚠️ ver nota abaixo
│   ├── create_projects_table.sql   # Migration Fase 4 (projects + project_phases)
│   ├── create_deal_activities_table.sql  # Migration Fase 3
│   ├── create_tech_capacities_table.sql  # Migration Fase 5.4 Passo 4
│   ├── create_inventory_tables.sql # Migration Fase 6 (7 tabelas de estoque) ✅ Aplicada
│   ├── security_rls_hardening.sql  # Sprint 1 de Segurança — 15 políticas RLS ✅ Aplicada
│   ├── security_audit_log.sql      # Sprint 2 — tabela audit_log + triggers em 5 tabelas
│   └── security_consent.sql        # Sprint 2 — tabela consent_records + RLS
│
└── /src
    ├── middleware.ts                # Refresh de sessão Supabase + proteção de rotas
    │
    ├── /app                        # Next.js App Router — rotas e layouts
    │   ├── layout.tsx              # Layout raiz (html, body, globals.css)
    │   ├── globals.css             # Estilos globais Tailwind v4
    │   │
    │   ├── /(auth)                 # Grupo de rotas: autenticação
    │   │   ├── layout.tsx          # Layout de auth (centralizado, sem sidebar)
    │   │   └── /login
    │   │       ├── page.tsx        # Página de login
    │   │       └── actions.ts      # Server Action: signIn + redirect por role
    │   │
    │   ├── /(painel)               # Grupo de rotas: painel do gestor
    │   │   ├── layout.tsx          # Guard: não-autenticado → /login; role fora de PAINEL_ROLES → /agenda
    │   │   ├── page.tsx            # Dashboard Hub — Server Component com cards filtrados por role
    │   │   ├── /crm
    │   │   │   ├── page.tsx        # Guard: gestor, comercial · busca companies + deals
    │   │   │   └── /clientes/[id]
    │   │   │       └── page.tsx    # Guard: gestor, comercial · Perfil 360° do cliente
    │   │   ├── /obras
    │   │   │   ├── page.tsx        # Guard: gestor, engenharia · lista de projetos
    │   │   │   └── /[id]
    │   │   │       └── page.tsx    # Guard: gestor, engenharia · detalhe da obra
    │   │   ├── /agendamento
    │   │   │   └── page.tsx        # Guard: gestor, engenharia · agenda de despacho
    │   │   ├── /estoque
    │   │   │   └── page.tsx        # Guard: gestor, almoxarifado · placeholder "Em Breve" (Fase 6)
    │   │   ├── /financeiro
    │   │   │   └── page.tsx        # Guard: gestor, financeiro · placeholder "Em Breve" (Fase 6)
    │   │   ├── /suporte
    │   │   │   └── page.tsx        # Guard: suporte · dashboard somente-leitura (Sprint 2 LGPD)
    │   │   └── /configuracoes/equipe
    │   │       └── page.tsx        # Guard: gestor, engenharia · gestão de equipe
    │   │
    │   ├── /(mobile)               # Grupo de rotas: PWA do técnico
    │   │   ├── layout.tsx          # Layout sem sidebar; MobileNav bottom bar
    │   │   └── /agenda
    │   │       └── page.tsx        # Server Component: OSs do dia do técnico
    │   │
    │   ├── /(cliente)              # Grupo de rotas: portal do cliente (futuro)
    │   └── /api
    │       └── /privacy
    │           └── /export
    │               └── route.ts    # GET /api/privacy/export — DSAR (LGPD Art. 18) ✅ Sprint 2
    │
    ├── /components                 # Componentes reutilizáveis de UI
    │   ├── /layout
    │   │   ├── Header.tsx          # Header do painel: avatar, nome, role, logout
    │   │   └── Sidebar.tsx         # Navegação lateral do painel (navItems)
    │   └── /ui                     # Primitivos de UI (shadcn/ui + Base UI wrappers)
    │       ├── badge.tsx
    │       ├── button.tsx
    │       ├── card.tsx
    │       ├── dialog.tsx          # Wrapper @base-ui/react/dialog (NÃO usa Radix)
    │       ├── input.tsx
    │       ├── label.tsx
    │       └── select.tsx
    │
    ├── /modules                    # CORAÇÃO DO SISTEMA — regras de negócio isoladas
    │   ├── /crm                    # ✅ Fase 1–3 entregues
    │   │   ├── schemas.ts          # PIPELINE_STAGES · STAGE_LABELS · Zod schemas
    │   │   ├── actions.ts          # createCompany · createDeal · updateDeal · deleteDeal
    │   │   ├── columns.tsx         # Interface Company + definição de colunas
    │   │   ├── CRMTabs.tsx         # Shell do módulo (tabs Clientes/Funil + selectedDeal)
    │   │   ├── CompaniesTable.tsx  # Tabela de clientes
    │   │   ├── CreateCompanySheet.tsx
    │   │   ├── CreateDealSheet.tsx
    │   │   ├── DealDetailsSheet.tsx
    │   │   ├── PipelineBoard.tsx   # Kanban DnD + Optimistic UI
    │   │   ├── ClientDealsTable.tsx  # Histórico de deals no perfil do cliente
    │   │   └── ActivitiesList.tsx  # Lista lazy-loaded de atividades (Fase 3)
    │   │
    │   ├── /projects               # ✅ Fase 4 entregue
    │   │   ├── schemas.ts          # projectPhaseFormSchema · updateProjectPhaseSchema · updateProjectDatesSchema
    │   │   ├── actions.ts          # createProjectFromDeal · createProjectPhase · updateProjectPhase · updateProjectDates
    │   │   ├── ProjectsGrid.tsx    # Grid de cards de obras (card = Link clicável)
    │   │   ├── ProjectDetails.tsx  # Detalhe da obra: KPIs + EditProjectDatesDialog + NewPhaseDialog
    │   │   └── PhaseDetailsSheet.tsx  # Sheet de edição de fase + ServiceOrdersList
    │   │
    │   ├── /fsm                    # ✅ Fase 5.1 entregue
    │   │   ├── schemas.ts          # SERVICE_ORDER_STATUSES · createServiceOrderSchema · interface ServiceOrder
    │   │   ├── actions.ts          # createServiceOrder
    │   │   └── ServiceOrdersList.tsx  # Lista lazy-loaded + CreateServiceOrderDialog
    │   │
    │   ├── /agenda                 # ✅ Fase 5.2 + 5.4 Passos 3–6 entregues
    │   │   ├── schemas.ts          # SchedulingStatus · TechCapacity · interfaces · scheduleOrderSchema · createAgendaBlockSchema · generateCapacitySchema
    │   │   ├── queries.ts          # getBacklogOrders · getActiveTechnicians · getBlockReasons
    │   │   ├── actions.ts          # scheduleOrder · createAgendaBlock · deleteAgendaBlock · confirmScheduling · deleteAgendaServiceOrder · unscheduleOrder · rescheduleOrder · generateCapacities
    │   │   └── AgendaBoard.tsx     # DndContext + Grid multi-dia + TechMultiSelect + GenerateCapacityDialog + AgendaBlockDialog + OsDetailDialog
    │   │
    │   ├── /mobile                 # ✅ Fase 5.3 + 5.4 Passos 1–2 entregues · Sprint 2 LGPD
    │   │   ├── schemas.ts          # Interface ServiceOrderMobile
    │   │   ├── queries.ts          # getTodayOrders(userId)
    │   │   ├── actions.ts          # acceptScheduling · refuseScheduling · startRoute · completeService · recordConsent
    │   │   └── AgendaMobile.tsx    # OsLifecycleCard + máquina de estados + ConsentDialog (LGPD Sprint 2)
    │   │
    │   ├── /team                   # ✅ Fase 5.4 Passo 5 entregue
    │   │   ├── schemas.ts          # TEAM_ROLES · ROLE_LABELS · TeamMember · createMemberSchema · updateMemberSchema
    │   │   ├── actions.ts          # createTeamMember · updateTeamMember · toggleMemberStatus
    │   │   └── TeamTable.tsx       # Tabela + CreateMemberDialog + EditMemberDialog
    │   │
    │   ├── /inventory              # 🔄 Fase 6 — fundação concluída
    │   │   ├── schemas.ts          # PRODUCT_TYPES · LOCATION_TYPES · MOVEMENT_TYPES · interfaces · Zod schemas
    │   │   └── actions.ts          # createProduct · createStockLocation · registerStockMovement
    │   └── /finance                # 📋 Fase 7 — a implementar
    │
    ├── /lib
    │   ├── utils.ts                # Utilitários: cn() · cleanEmptyStrings() é definido localmente em cada actions.ts
    │   └── /supabase
    │       ├── client.ts           # createBrowserClient — uso em Client Components
    │       ├── server.ts           # createServerClient — uso em Server Components e Server Actions
    │       ├── middleware.ts       # updateSession — refresh de sessão por request
    │       └── admin.ts            # createAdminClient — SUPABASE_SERVICE_ROLE_KEY (somente server)
    │
    ├── /types                      # Tipagens globais (futuro: geradas pelo Supabase CLI)
    └── /store                      # Estado global (futuro: Zustand ou Context API)
```

**Regras de Estrutura (Imutáveis):**
- Proibido criar lógica de negócio dentro de `/app` — usar sempre `/modules`
- Proibido criar arquivos de utils genéricos sem módulo correspondente
- Proibido misturar imports de server com client components sem boundary explícita

---

## 6. Schema do Banco de Dados (Supabase / PostgreSQL)

### Tabela: `companies`
| Coluna | Tipo | Restrição |
|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `trading_name` | `text` | NOT NULL |
| `legal_name` | `text` | nullable |
| `cnpj` | `text` | nullable |
| `email` | `text` | nullable |
| `phone` | `text` | nullable |
| `zip_code` | `text` | nullable |
| `address` | `text` | nullable |
| `city` | `text` | nullable |
| `state` | `text` | nullable (2 chars, UF) |
| `notes` | `text` | nullable |
| `created_at` | `timestamptz` | default `now()` |

### Tabela: `deals`
| Coluna | Tipo | Restrição |
|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `title` | `text` | NOT NULL |
| `company_id` | `uuid` | FK → `companies.id` |
| `value` | `numeric` | nullable |
| `stage` | `text` | CHECK enum · NOT NULL |
| `expected_close_date` | `date` | nullable |
| `notes` | `text` | nullable |
| `created_at` | `timestamptz` | default `now()` |

**Enum `stage` (valores válidos):**
```
prospeccao · visita_tecnica · proposta_enviada · contrato_fechado · perdido
```

### Tabela: `deal_activities`
| Coluna | Tipo | Restrição |
|---|---|---|
| `id` | `uuid` | PK |
| `deal_id` | `uuid` | FK → `deals.id` |
| `user_id` | `uuid` | FK → `auth.users.id` |
| `type` | `text` | `'call' \| 'visit' \| 'email' \| 'proposal' \| 'note'` |
| `description` | `text` | NOT NULL |
| `scheduled_at` | `timestamptz` | nullable |
| `completed_at` | `timestamptz` | nullable |
| `created_at` | `timestamptz` | default `now()` |

### Tabela: `profiles`
| Coluna | Tipo | Restrição |
|---|---|---|
| `id` | `uuid` | PK, FK → `auth.users.id` |
| `full_name` | `text` | nullable |
| `role` | `user_role` ENUM | `'gestor' \| 'engenharia' \| 'comercial' \| 'financeiro' \| 'almoxarifado' \| 'tecnico'` (+ legados: `'admin'`, `'cliente'`) |
| `status` | `text` | `'ativo' \| 'inativo'` |
| `created_at` | `timestamptz` | default `now()` |

**Migration aplicada (Refinamento RBAC):**
```sql
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'engenharia';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'comercial';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'almoxarifado';
```
Os valores `admin` e `cliente` permanecem no ENUM por compatibilidade — não são expostos na UI nem atribuíveis pelo sistema.

### Tabela: `projects`
| Coluna | Tipo | Restrição |
|---|---|---|
| `id` | `uuid` | PK |
| `deal_id` | `uuid` | FK → `deals.id` · UNIQUE |
| `company_id` | `uuid` | FK → `companies.id` |
| `name` | `text` | NOT NULL |
| `status` | `text` | NOT NULL |
| `budget` | `numeric` | nullable (sempre `null` na criação — privacidade financeira) |
| `start_date` | `date` | nullable |
| `end_date` | `date` | nullable |
| `created_at` | `timestamptz` | default `now()` |

### Tabela: `project_phases`
| Coluna | Tipo | Restrição |
|---|---|---|
| `id` | `uuid` | PK |
| `project_id` | `uuid` | FK → `projects.id` |
| `name` | `text` | NOT NULL |
| `description` | `text` | nullable |
| `status` | `text` | NOT NULL |
| `order_index` | `integer` | NOT NULL |
| `start_date` | `date` | nullable |
| `end_date` | `date` | nullable |
| `estimated_cost` | `numeric` | nullable |
| `created_at` | `timestamptz` | default `now()` |
| `updated_at` | `timestamptz` | default `now()` |

### Tabela: `service_orders`
| Coluna | Tipo | Restrição |
|---|---|---|
| `id` | `uuid` | PK |
| `phase_id` | `uuid` | FK → `project_phases.id` |
| `project_id` | `uuid` | FK → `projects.id` |
| `company_id` | `uuid` | FK → `companies.id` |
| `assigned_to` | `uuid` | FK → `auth.users.id` (técnico) |
| `title` | `text` | NOT NULL |
| `description` | `text` | nullable |
| `status` | `text` | `'pending' \| 'in_progress' \| 'completed' \| 'cancelled'` |
| `checklists` | `jsonb` | nullable |
| `scheduled_at` | `timestamptz` | nullable (armazenado com offset UTC) |
| `scheduled_end` | `timestamptz` | nullable |
| `completed_at` | `timestamptz` | nullable |
| `scheduling_status` | `text` | `'unconfirmed' \| 'confirmed' \| 'refused_by_tech'` |
| `os_number` | `serial` | auto-incremento legível (ex: OS-001) |
| `latitude` | `numeric` | nullable |
| `longitude` | `numeric` | nullable |
| `execution_notes` | `text` | nullable — Parecer técnico escrito no encerramento da OS |
| `photos_urls` | `text[]` | nullable — Array de URLs das fotos de evidência no Supabase Storage |
| `signature_url` | `text` | nullable — URL da assinatura digital do cliente no Supabase Storage |
| `created_at` | `timestamptz` | default `now()` |
| `updated_at` | `timestamptz` | default `now()` |

**Realtime:** `ALTER PUBLICATION supabase_realtime ADD TABLE service_orders;` ✅ aplicado

### Tabela: `block_reasons`
| Coluna | Tipo | Restrição |
|---|---|---|
| `id` | `uuid` | PK |
| `name` | `text` | NOT NULL (ex: "Atestado", "Férias", "Treinamento") |
| `color` | `text` | NOT NULL (hex, ex: "#EF4444") |

### Tabela: `agenda_blocks`
| Coluna | Tipo | Restrição |
|---|---|---|
| `id` | `uuid` | PK |
| `technician_id` | `uuid` | FK → `auth.users.id` |
| `reason_id` | `uuid` | FK → `block_reasons.id` |
| `block_date` | `date` | NOT NULL |
| `start_time` | `time` | NOT NULL |
| `end_time` | `time` | NOT NULL |
| `notes` | `text` | nullable |
| `created_at` | `timestamptz` | default `now()` |

### Tabela: `tech_capacities`
| Coluna | Tipo | Restrição |
|---|---|---|
| `id` | `uuid` | PK |
| `technician_id` | `uuid` | FK → `auth.users.id` ON DELETE CASCADE, NOT NULL |
| `work_date` | `date` | NOT NULL |
| `created_by` | `uuid` | FK → `auth.users.id` |
| `created_at` | `timestamptz` | default `now()` |

**UNIQUE:** `(technician_id, work_date)` — INSERT com `ON CONFLICT DO NOTHING`

### Tabela: `audit_log` ✅ Sprint 2 LGPD
| Coluna | Tipo | Restrição |
|---|---|---|
| `id` | `uuid` | PK |
| `table_name` | `text` | NOT NULL |
| `record_id` | `uuid` | NOT NULL |
| `action` | `text` | CHECK `'INSERT' \| 'UPDATE' \| 'DELETE'` · NOT NULL |
| `old_data` | `jsonb` | nullable (NULL em INSERT) |
| `new_data` | `jsonb` | nullable (NULL em DELETE) |
| `changed_by` | `uuid` | FK → `auth.users.id` ON DELETE SET NULL |
| `changed_at` | `timestamptz` | NOT NULL · default `now()` |

**RLS:** INSERT para qualquer `auth.uid() IS NOT NULL` · SELECT para `gestor` e `admin` · UPDATE/DELETE bloqueados (sem política = negado). **Retenção: 5 anos.**

**Triggers ativos (via `fn_audit_log_trigger` SECURITY DEFINER):** `service_orders`, `profiles`, `companies`, `deals`, `consent_records`.

### Tabela: `consent_records` ✅ Sprint 2 LGPD
| Coluna | Tipo | Restrição |
|---|---|---|
| `id` | `uuid` | PK |
| `user_id` | `uuid` | FK → `auth.users.id` ON DELETE CASCADE, NOT NULL |
| `consent_type` | `text` | CHECK `'gps_location' \| 'photo_upload' \| 'signature'` · NOT NULL |
| `consent_given` | `boolean` | NOT NULL |
| `service_order_id` | `uuid` | FK → `service_orders.id` ON DELETE SET NULL |
| `ip_address` | `text` | nullable |
| `user_agent` | `text` | nullable |
| `created_at` | `timestamptz` | NOT NULL · default `now()` |

**RLS:** técnico → SELECT own + INSERT own · gestor/admin → SELECT all · suporte → SELECT all · UPDATE/DELETE bloqueados.

---

## 7. Perfis de Acesso (RBAC)

### 7.1 Cargos Oficiais

| Cargo (role) | Descrição | Acesso |
|---|---|---|
| **Gestor** (`gestor`) | Diretor / responsável geral | Acesso total a todos os módulos |
| **Engenharia** (`engenharia`) | Gestor de obras e campo | Obras, Agendamento e Equipe (somente criar técnicos) |
| **Comercial** (`comercial`) | Equipe de vendas | Apenas CRM (Clientes e Funil) |
| **Financeiro** (`financeiro`) | Equipe de finanças | Apenas módulo Financeiro |
| **Almoxarifado** (`almoxarifado`) | Controlador de estoque | Apenas módulo Estoque |
| **Técnico de Campo** (`tecnico`) | Executor de OS | Apenas PWA mobile (`/agenda`) — sem acesso ao painel |

> Roles legados (`admin`, `cliente`) existem no ENUM do banco por compatibilidade histórica mas não são atribuíveis via UI. `admin` é tratado como `gestor` nos guards.

### 7.2 Matriz de Permissões por Rota

| Rota | gestor | engenharia | comercial | financeiro | almoxarifado | tecnico |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| `/` (Dashboard Hub) | ✅ 6 cards | ✅ 3 cards | ✅ 1 card | ✅ 1 card | ✅ 1 card | ❌ → `/agenda` |
| `/crm` | ✅ | ❌ → `/` | ✅ | ❌ → `/` | ❌ → `/` | ❌ → `/agenda` |
| `/obras` | ✅ | ✅ | ❌ → `/` | ❌ → `/` | ❌ → `/` | ❌ → `/agenda` |
| `/agendamento` | ✅ | ✅ | ❌ → `/` | ❌ → `/` | ❌ → `/` | ❌ → `/agenda` |
| `/financeiro` | ✅ | ❌ → `/` | ❌ → `/` | ✅ | ❌ → `/` | ❌ → `/agenda` |
| `/estoque` | ✅ | ❌ → `/` | ❌ → `/` | ❌ → `/` | ✅ | ❌ → `/agenda` |
| `/configuracoes/equipe` | ✅ | ✅ * | ❌ → `/` | ❌ → `/` | ❌ → `/` | ❌ → `/agenda` |
| `/agenda` (mobile PWA) | ❌ → `/` | ❌ → `/` | ❌ → `/` | ❌ → `/` | ❌ → `/` | ✅ |

\* `engenharia` acessa `/configuracoes/equipe` mas só pode criar/editar usuários com role `tecnico`.

### 7.3 Cards do Dashboard Hub por Cargo

| Card | Ícone | Cargos que visualizam |
|---|---|---|
| CRM | Users | gestor, comercial |
| Obras | HardHat | gestor, engenharia |
| Agenda | Calendar | gestor, engenharia |
| Financeiro | DollarSign | gestor, financeiro |
| Estoque | Package | gestor, almoxarifado |
| Equipe | UserCog | gestor, engenharia |

---

## 8. Autenticação e Proteção de Rotas ✅ Implementado

- Implementada via **Supabase Auth com SSR** (`@supabase/ssr`)
- Três clientes Supabase separados:
  - `lib/supabase/client.ts` — uso em Client Components
  - `lib/supabase/server.ts` — uso em Server Components e Server Actions
  - `lib/supabase/middleware.ts` — refresh de sessão em cada request
  - `lib/supabase/admin.ts` — SUPABASE_SERVICE_ROLE_KEY (Supabase Admin, somente server)
- `src/middleware.ts` — refresh de sessão + redirect para `/login` se não autenticado

### Roteamento por Role

| Grupo | Proteção de Acesso |
|---|---|
| `(painel)/layout.tsx` | Allowlist `PAINEL_ROLES` — role fora da lista → `/agenda`; não autenticado → `/login` |
| Cada `page.tsx` de módulo | Guard individual — role não autorizado → `/` (Dashboard Hub) |
| `(mobile)/agenda/page.tsx` | `role !== 'tecnico'` → `/`; não autenticado → `/login` |
| `Sidebar.tsx` | Filtra `navItems` por `ROLE_NAV_ACCESS[role]` — itens invisíveis para o cargo não são renderizados |

**`PAINEL_ROLES` (allowlist do layout):**
```typescript
const PAINEL_ROLES = ["gestor", "engenharia", "comercial", "financeiro", "almoxarifado", "admin", "suporte"];
```

**Fluxo de login (`src/app/(auth)/login/actions.ts`):**
1. `signInWithPassword` → autentica
2. Busca `profiles.role` via `user.id`
3. `role === 'tecnico'` → `redirect('/agenda')` (PWA mobile)
4. Qualquer outro role de painel → `redirect('/')` (Dashboard Hub)

---

## 9. Módulos do Sistema — Status Detalhado

---

### MÓDULO CRM ✅ FASES 1–3 ENTREGUES

#### Arquitetura do Módulo

```
/src/modules/crm/
  schemas.ts           — PIPELINE_STAGES · STAGE_LABELS · companyFormSchema · dealFormSchema · updateDealSchema
  actions.ts           — createCompany · createDeal · updateDeal · deleteDeal
  columns.tsx          — Interface Company + colunas da tabela
  CRMTabs.tsx          — Shell: tabs Clientes/Funil + estado selectedDeal
  CompaniesTable.tsx   — Tabela de clientes: estado vazio, erro, contador
  CreateCompanySheet.tsx
  CreateDealSheet.tsx
  DealDetailsSheet.tsx — Edição + exclusão + botão "Iniciar Obra" (stage = contrato_fechado)
  PipelineBoard.tsx    — Kanban DnD + DragOverlay + Optimistic UI
  ClientDealsTable.tsx — Histórico de deals no perfil 360°
  ActivitiesList.tsx   — Lazy-loaded: atividades de cada deal (Fase 3)
```

**Rota:** `src/app/(painel)/crm/page.tsx` — Server Component

**Funcionalidades entregues:**
- Tabela de clientes com CRUD (criação via Sheet lateral)
- Kanban de funil com DnD bidirecional e Optimistic UI
- Perfil 360° de cliente em `/crm/clientes/[id]` com histórico de deals e KPIs
- Registro de atividades (calls, visitas, emails, propostas) por deal — lazy load
- Handoff CRM → Obras: botão "Iniciar Obra" no `DealDetailsSheet` (aparece apenas quando `stage = contrato_fechado`, verifica duplicata antes de criar)

**Server Actions:**
```typescript
createCompany(data): Promise<{ success: true } | { error: string }>
createDeal(data): Promise<{ success: true } | { error: string }>
updateDeal(id, data): Promise<{ success: true } | { error: string }>
deleteDeal(id): Promise<{ success: true } | { error: string }>
```

---

### MÓDULO OBRAS ✅ FASE 4 ENTREGUE

#### Arquitetura do Módulo

```
/src/modules/projects/
  schemas.ts              — projectPhaseFormSchema · updateProjectPhaseSchema · updateProjectDatesSchema
  actions.ts              — createProjectFromDeal · createProjectPhase · updateProjectPhase · updateProjectDates
  ProjectsGrid.tsx        — Grid de cards (card inteiro = Link clicável)
  ProjectDetails.tsx      — Detalhe da obra: KPIs + EditProjectDatesDialog + NewPhaseDialog + lista de fases
  PhaseDetailsSheet.tsx   — Sheet de edição de fase + ServiceOrdersList (FSM) + placeholder Materiais
```

**Rotas:**
- `src/app/(painel)/obras/page.tsx` — lista de projetos
- `src/app/(painel)/obras/[id]/page.tsx` — detalhe da obra

**Regra de privacidade financeira:** `projects.budget` é sempre `null` na criação — o valor da venda (`deals.value`) não é espelhado para a Engenharia.

---

### MÓDULO FSM — ORDENS DE SERVIÇO ✅ FASE 5.1 ENTREGUE

#### Arquitetura do Módulo

```
/src/modules/fsm/
  schemas.ts             — SERVICE_ORDER_STATUSES · createServiceOrderSchema · interface ServiceOrder
  actions.ts             — createServiceOrder(phaseId, projectId, companyId, data)
  ServiceOrdersList.tsx  — Lazy fetch por phase_id · CreateServiceOrderDialog (@base-ui)
```

**Integração:** `PhaseDetailsSheet` renderiza `<ServiceOrdersList>` — fetch lazy no mount (Regra 8, sem over-fetching).

**Padrão de retorno obrigatório para Server Actions com union type:**
```typescript
// ✅ Correto — TypeScript narrowing
if ('error' in result) { toast.error(result.error) }
// ❌ Proibido — falha no build strict
if (result.error) { ... }
```

---

### MÓDULO AGENDA DE DESPACHO ✅ FASE 5.2 + 5.4 ENTREGUE

#### Arquitetura do Módulo

```
/src/modules/agenda/
  schemas.ts      — SchedulingStatus · TechCapacity · interfaces · scheduleOrderSchema · createAgendaBlockSchema · generateCapacitySchema
  queries.ts      — getBacklogOrders · getActiveTechnicians · getBlockReasons
  actions.ts      — scheduleOrder · createAgendaBlock · deleteAgendaBlock · confirmScheduling
                    deleteAgendaServiceOrder · unscheduleOrder · rescheduleOrder · generateCapacities
  AgendaBoard.tsx — DndContext + Grid multi-dia + TechMultiSelect + GenerateCapacityDialog
                    AgendaBlockDialog + OsDetailDialog (todos fora de loops — Regra 5)
```

**Rota:** `src/app/(painel)/agendamento/page.tsx`

**Funcionalidades entregues:**
- Timegrid com linhas = `tech_capacities` (não mais todos os técnicos ativos automaticamente)
- Slots: MORNING=[8,9,10,11] · AFTERNOON=[13,14,15,16] · divisor visual de almoço
- DnD bidirecional: backlog→slot, slot→slot, slot→backlog (desagendar)
- Slot ID format: `${techId}::${dateStr}::${hour}` — parse via `split('::')`
- Capacidade dinâmica: `GenerateCapacityDialog` + `TechMultiSelect` para criar linhas de escala
- Bloqueios de capacidade: `AgendaBlockDialog` com motivo e cor
- `OsDetailDialog`: confirmar, excluir OS, reagendar, link para obra
- **Supabase Realtime:** merge granular via `payload.new` no `useEffect` — sem F5

**Trava de segurança RBAC — `getActiveTechnicians()` (IMUTÁVEL):**
```typescript
// ✅ Correto — filtra por status E role; nunca expõe gestores/engenharia no grid
.eq("status", "ativo")
.eq("role", "tecnico")

// ❌ PROIBIDO — retornaria todos os profiles ativos, independente de cargo
.eq("status", "ativo")  // sem filtro de role
```
> O `TechMultiSelect` e o `GenerateCapacityDialog` dependem desta query. Remover o filtro de role exibiria gestores e outros cargos como se fossem técnicos disponíveis para escala.

**Fix crítico de timezone (IMUTÁVEL):**
```typescript
// ✅ Correto — hora local sem shift UTC
format(date, "yyyy-MM-dd'T'HH:mm:ss")  // date-fns

// ❌ PROIBIDO — causa salto de +3h no Brasil
new Date().toISOString()
```

---

### MÓDULO PWA DO TÉCNICO ✅ FASE 5.3 + 5.4 PASSOS 1–2 ENTREGUE

#### Arquitetura do Módulo

```
/src/modules/mobile/
  schemas.ts       — Interface ServiceOrderMobile
  queries.ts       — getTodayOrders(userId): OSs de hoje + atrasadas (pending/in_progress)
  actions.ts       — acceptScheduling · refuseScheduling · startRoute · completeService · recordConsent
  AgendaMobile.tsx — OsLifecycleCard + máquina de estados + useTransition por card + ConsentDialog (LGPD)
```

**Rota:** `src/app/(mobile)/agenda/page.tsx` · Layout: `src/app/(mobile)/layout.tsx`

**Filtro getTodayOrders:**
```sql
-- Exibe: OSs de hoje (qualquer status) + anteriores com status pending/in_progress
-- Oculta: OSs concluídas de dias anteriores
.or('and(scheduled_at.gte.todayStart,scheduled_at.lte.todayEnd),and(scheduled_at.lt.todayStart,status.in.(pending,in_progress))')
```

**Fix crítico mobile — datas locais:**
```typescript
// ✅ Correto — opera com data local no servidor
format(new Date(), 'yyyy-MM-dd') + 'T00:00:00'

// ❌ PROIBIDO — startOfDay+addDays operam em UTC no servidor Node.js
startOfDay(new Date())
```

---

### MÓDULO EQUIPE ✅ FASE 5.4 PASSO 5 ENTREGUE

#### Arquitetura do Módulo

```
/src/modules/team/
  schemas.ts    — TEAM_ROLES · ROLE_LABELS · TeamMember · createMemberSchema · updateMemberSchema
  actions.ts    — createTeamMember · updateTeamMember · toggleMemberStatus
  TeamTable.tsx — Tabela + CreateMemberDialog + EditMemberDialog
```

**Rota:** `src/app/(painel)/configuracoes/equipe/page.tsx`

**Regras críticas:**
- `createTeamMember` → `adminClient.auth.admin.createUser` (email_confirm: true) → upsert profiles
- Rollback seguro: se upsert de profiles falhar, deleta o usuário do Auth para evitar órfão
- E-mail não existe em `profiles` — busca via `adminClient.auth.admin.listUsers` + `Map<userId, email>`
- `TeamTable` recebe prop `currentUserRole` → filtra dropdown de cargos (engenharia só vê `tecnico`)
- `actions.ts` valida o role do criador no server: `engenharia` só pode criar/editar `tecnico` — retorna erro se tentar outro role

**Filtro de visibilidade por role — `/configuracoes/equipe/page.tsx` (IMUTÁVEL):**
```typescript
// ✅ Correto — engenharia visualiza apenas técnicos; gestor vê todos
let profilesQuery = supabase.from("profiles").select("...");
if (callerRole === "engenharia") {
  profilesQuery = profilesQuery.eq("role", "tecnico");
}

// ❌ PROIBIDO — query sem filtro condicional exibiria todos os membros para engenharia
```
> Este filtro é aplicado no **servidor** (Server Component), garantindo que o cargo `engenharia` jamais receba dados de outros cargos mesmo via manipulação de cliente.

---

## 10. Regras de Ouro — Lições Aprendidas (Obrigatórias)

Estas regras são o resultado de bugs reais encontrados e resolvidos em produção. **Ignorar qualquer uma delas quebrará o build ou causará bugs críticos.**

---

### REGRA 1 — Zod v4: Proibido `z.coerce.number()`

```typescript
// ❌ NUNCA — causa NaN/0 em Zod v4 com strings vazias
value: z.coerce.number().optional()

// ✅ SEMPRE — z.number() + parseFloat manual no onChange
value: z.number().min(0).optional()
onChange={(e) => field.onChange(e.target.value === "" ? undefined : parseFloat(e.target.value))}
```

---

### REGRA 2 — Lifecycle de Sheets: `form.reset()` + `form.clearErrors()` obrigatórios

```typescript
// ✅ Sheet de criação — limpa ao fechar
useEffect(() => {
  if (!open) { form.reset(emptyState); form.clearErrors() }
}, [open, form])

// ✅ Sheet de edição — injeta dados ao abrir, limpa ao fechar
useEffect(() => {
  if (item) { form.reset({ ...item }); form.clearErrors() }
  else { form.reset() }
}, [item, form])
```

---

### REGRA 3 — Input Sync: `{...field}` obrigatório no modo edição

```typescript
// ✅ Sempre spread o field no Controller
<Controller control={form.control} name="title"
  render={({ field }) => <input {...field} placeholder="..." />}
/>
```

---

### REGRA 4 — DragOverlay fora do `overflow-x-auto`, dentro do `DndContext`

```tsx
<DndContext>
  <div className="overflow-x-auto">  {/* scroll container */}
    {/* colunas/slots aqui */}
  </div>
  <DragOverlay>  {/* FORA do overflow — sem clipping */}
    {activeItem && <CardView item={activeItem} />}
  </DragOverlay>
</DndContext>
```

---

### REGRA 5 — Sheets e Dialogs vivem no componente PAI, nunca dentro de loops

```
// ✅ Correto
ParentComponent (gerencia selectedItem)
  └── ListComponent (recebe onSelect callback)
  └── ItemDetailsSheet (fora do loop — sem z-index clash)

// ❌ Errado
ParentComponent
  └── ListComponent
       └── items.map(item => <ItemDetailsSheet />) // Sheet dentro de loop = bugs de z-index
```

---

### REGRA 6 — Server Actions: `"use server"` + `safeParse` + retorno tipado

```typescript
"use server"
export async function createItem(data: unknown) {
  const parsed = schema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Dados inválidos" }
  // ...
  return { success: true as const }
}
```

---

### REGRA 7 — `cleanEmptyStrings()` obrigatório antes de INSERT/UPDATE

```typescript
function cleanEmptyStrings(data: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, v === "" ? null : v])
  )
}
// Aplicar SEMPRE antes de .insert() ou .update() no Supabase
```

---

### REGRA 8 — Lazy Loading para sub-recursos dentro de Sheets/Modais

- **Proibido:** JOIN de sub-recursos pesados na query principal apenas para alimentar um Modal
- **Proibido:** `<Sheet>` dentro de outro `<Sheet>` (Sheet Inception)
- **Correto:** componente filho dentro do Sheet faz seu próprio fetch via `useEffect` no mount

---

### REGRA 9 — TypeScript Narrowing em union types de Server Actions

```typescript
// Tipo de retorno: { success: true } | { error: string }

// ✅ Correto — narrowing via 'in'
if ('error' in result) { toast.error(result.error) }

// ❌ PROIBIDO — falha no build TypeScript strict (tsc --noEmit da Vercel)
if (result.error) { toast.error(result.error) }
```

---

### REGRA 10 — Timezone: Proibido `toISOString()` para timestamps locais

```typescript
// ✅ Correto — preserva hora local (sem shift UTC)
import { format } from 'date-fns'
format(date, "yyyy-MM-dd'T'HH:mm:ss")

// ❌ PROIBIDO — converte para UTC, causa salto de +3h no Brasil
new Date().toISOString()
startOfDay(new Date())  // opera em UTC no Node.js
```

---

## 11. Padrões de UI/UX

### Sheets Laterais
- Largura máxima: `max-w-lg` (512px)
- Animação: `translate-x-full` → `translate-x-0` com `duration-300 ease-in-out`
- Overlay: `bg-black/50` com `z-40`, Sheet com `z-50`
- Estrutura: Header (`border-b`) + Form (`flex-1 overflow-y-auto`) + Footer (`border-t`)
- Footer padrão: Cancelar (ghost) + Salvar (primary) à direita
- Footer de edição: Excluir (destructive) à esquerda + Cancelar/Salvar à direita

### Formulários
- Agrupamento em `<fieldset>` com `<legend>` uppercase tracking-widest
- Feedback de erro: `text-xs text-destructive` abaixo do input
- Input com erro: `border-destructive focus:ring-destructive/50`
- Loading: `<Loader2 className="animate-spin" />` + "Salvando..."

**Padrão de Placeholders (IMUTÁVEL — adotado globalmente):**
- **Proibido:** prefixos verbosos como `"Digite o..."`, `"Descreva..."`, `"Registre..."`, `"Ex: ..."`, `"Notas sobre..."`, nomes internos da empresa como valor de exemplo visível ao usuário.
- **Correto:** rótulo mínimo e direto ou call-to-action neutro
  ```
  ❌ "Ex: Rede FTTH - Condomínio Solar"  →  ✅ "Adicione um título"
  ❌ "Descreva o que será executado..."   →  ✅ "Descrição da fase"
  ❌ "Notas internas sobre o cliente..."  →  ✅ "Observações"
  ❌ "Digite o e-mail corporativo"        →  ✅ "E-mail corporativo"
  ❌ "NOXCOM Telecom"                     →  ✅ "Noxcom"
  ❌ "NOXCOM Telecomunicações LTDA"       →  ✅ "Noxcom"
  ```
- **Exceção permitida:** máscaras de formato (`"00.000.000/0000-00"`, `"(11) 9 9999-9999"`) e hints técnicos úteis (`"Mínimo 8 caracteres"`) — mantidos pois auxiliam o preenchimento sem instrução verbal.

### Mobile (PWA)
- Botões mínimos `h-14 text-lg` — área de toque do polegar
- `useTransition` isolado por card (4 estados independentes por `OsLifecycleCard`)
- Safe area inset iOS no `MobileNav` bottom bar

### Kanban
- Cards: `rounded-lg border bg-card shadow-sm`
- Hover: `-translate-y-0.5 shadow-md border-primary/30`
- Arrastando: `opacity-40 cursor-grabbing`
- DragOverlay: `rotate-1 shadow-xl w-[256px]`
- Coluna ativa: `border-primary/50 bg-primary/5`

---

## 12. Roadmap de Status

| Fase | Descrição | Status |
|---|---|---|
| Fase 1 | CRM Base (Funil + Clientes) | ✅ Concluída |
| Fase 2 | Perfil do Cliente 360° | ✅ Concluída |
| Fase 3 | Agenda e Tarefas nas Oportunidades | ✅ Concluída |
| Fase 4 | Handoff CRM→Obras + Dashboard de Obras | ✅ Concluída |
| Fase 5.1 | FSM Backoffice de OS | ✅ Concluída |
| Fase 5.2 | Agenda de Despacho | ✅ Concluída |
| Fase 5.3 | PWA do Técnico | ✅ Concluída |
| Fase 5.4 | Refinamento Operacional (6 passos) | ✅ Concluída |
| **Refinamento RBAC + Dashboard** | **RBAC com 6 cargos + Dashboard Hub + Placeholders** | **✅ Concluído** |
| **Ajustes UX + Fix Redirect** | **Placeholders CRM + bug redirect pós-login → `/`** | **✅ Concluído** |
| **Fase 6 — Fundação** | **Migration SQL (7 tabelas) + Schemas Zod + Server Actions** | **✅ Concluído** |
| **Sprint 2 LGPD** | **audit_log + consent_records + /suporte + ConsentDialog mobile + DSAR endpoint** | **✅ Concluído** |
| **Fase 6 — UI** | **Tela de Catálogo de Produtos + Tela de Localizações + Tela de Movimentações** | **📋 Próxima** |
| Fase 7 | Financeiro | 📋 Planejada |
| Fase 8 | Portal do Cliente (Visão BI) | 📋 Planejada |

---

## 13. Fase 6 — Estoque e Almoxarifado 🔄 Em Andamento

**Objetivo:** Controlar o fluxo completo de materiais — do almoxarifado central até a baixa no campo pelo técnico — integrando estoque ao ciclo de vida da OS e ao custo operacional das obras.

**Branch ativa:** `feature/fase-6-estoque`

### 13.0 Fundação de Dados ✅ Concluída

#### Arquitetura do Módulo (estado atual)

```
/src/modules/inventory/
  schemas.ts   — PRODUCT_TYPES · PRODUCT_UNITS · LOCATION_TYPES · MOVEMENT_TYPES · SERIAL_ITEM_STATUSES
                 interfaces: Product · StockLocation · StockBalance · StockMovement · SerialItem · CableReel · OsMaterialConsumption
                 Zod schemas: createProductSchema · stockMovementSchema · createStockLocationSchema · osMaterialConsumptionSchema
  actions.ts   — createProduct · createStockLocation · registerStockMovement
```

**Migration aplicada no Supabase:** `create_inventory_tables.sql` (raiz do projeto)

#### Tabelas criadas no banco

| Tabela | Função |
|---|---|
| `products` | Catálogo: `type` text ('equipment'\|'supply'\|'cable'), SKU unique, custo médio, soft delete |
| `stock_locations` | `type` text ('warehouse'\|'tecnico'); `technician_id` null = Almoxarifado Central |
| `inventory_stock` | Saldo atual por (product_id, location_id) — tabela dedicada com UNIQUE constraint |
| `stock_movements` | Log imutável: `from_location` null = entrada NF; `to_location` null = consumo em campo |
| `serial_items` | Equipamentos rastreados por `serial_number` + `mac_address` |
| `cable_reels` | Bobinas com `label` (ex: APW3040) + `current_length_m` decrementado no consumo |
| `os_material_consumption` | Baixa da OS: vincula `service_order_id` + `cable_reel_id` opcional |

**RLS:** habilitada em todas as 7 tabelas. `gestor` e `almoxarifado` → ALL; `tecnico` → SELECT + INSERT (consumo).

#### Server Actions

```typescript
createProduct(data): Promise<{ success: true } | { error: string }>
createStockLocation(data): Promise<{ success: true } | { error: string }>
registerStockMovement(data): Promise<{ success: true } | { error: string }>
```

**Lógica de saldo em `registerStockMovement`:**
1. Pre-flight: verifica `from_location.quantity >= quantity` antes de qualquer escrita
2. INSERT em `stock_movements` (log imutável)
3. UPSERT em `inventory_stock` via `adminClient` (necessário pela RLS de `tecnico`)

> **TODO (próxima sub-fase):** Criar database trigger `trg_update_inventory_stock_on_movement` para garantir atomicidade entre `stock_movements` e `inventory_stock`.

#### Nota de auditoria — database_schema.sql

O arquivo `database_schema.sql` (gerado em 2026-03-12 como design arquitetural) foi **parcialmente aplicado** ao Supabase de produção. As tabelas `products`, `inventory_stock`, `serial_items`, `cable_reels` e `os_material_consumption` já existiam com schemas da fase de planejamento. A migration `create_inventory_tables.sql` usou `CREATE TABLE IF NOT EXISTS` e `DROP POLICY IF EXISTS` para ser idempotente.

> ⚠️ **DISCREPÂNCIA CRÍTICA DE NOMES DE COLUNA (descoberta em 2026-03-23 — auditoria de segurança):**
>
> O `database_schema.sql` usa `service_orders.technician_id` (nome do design), mas a coluna **real em produção** chama-se `service_orders.assigned_to`. Todo o código da aplicação e o PRD Seção 6 já usam o nome correto (`assigned_to`). Qualquer SQL escrito manualmente que referencie `service_orders` deve usar `assigned_to`, nunca `technician_id`.
>
> | Tabela | Coluna no design (database_schema.sql) | Coluna real em produção |
> |---|---|---|
> | `service_orders` | `technician_id` | **`assigned_to`** ← usar sempre este |
> | `tech_capacities` | `technician_id` | `technician_id` ✅ (correto — criado por create_tech_capacities_table.sql) |
> | `agenda_blocks` | `technician_id` | `technician_id` ✅ (correto) |
> | `stock_locations` | `technician_id` | `technician_id` ✅ (correto — criado por create_inventory_tables.sql) |

### 13.1 Cadastro de Produtos e Materiais

- **Catálogo de itens:** cabos (por metragem), conectores, roteadores, switches, câmeras e acessórios
- **Categorias:**
  - **Equipamentos de Alto Valor:** controle por Nº de Série / MAC Address
  - **Insumos:** consumo por quantidade ou metragem
- **Campos:** nome, SKU, unidade (m, un, cx), custo unitário, estoque mínimo de alerta
- **Bobinas de cabo:** identificadas por etiqueta (ex: APW3040); metragem inicial + metragem restante → consumo calculado automaticamente

### 13.2 Almoxarifado e Movimentação

- **Almoxarifado Central:** entrada de notas fiscais (compras) + transferência para os técnicos
- **Estoque do Técnico:** estoque individual atrelado ao profissional — carregado via transferência do central
- **Rastreabilidade:** todo movimento (entrada, transferência, baixa) registrado com data, usuário e referência (OS / Obra)
- **Alerta de estoque mínimo:** notificação quando item atingir limiar configurado

### 13.3 Baixa de Materiais na OS (PWA do Técnico)

- Ao encerrar uma OS, o técnico informa os materiais utilizados no PWA mobile
- Baixa automática no Estoque do Técnico
- Para bobinas: informa metragem consumida → sistema recalcula metragem restante
- Registro vinculado à OS e à Fase da Obra para cálculo de custo operacional

### 13.4 Relatórios de Consumo

- Consumo por Obra / Fase (materiais utilizados vs. estimado)
- Consumo por Técnico no período
- Custo Médio ponderado por item (calculado a cada nova entrada de NF)
- Integração futura com módulo Financeiro (Fase 7) para DRE de Obra

### 13.5 Tabelas Propostas para a Fase 6

```sql
-- Catálogo de produtos
CREATE TABLE products (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,
  sku           text UNIQUE,
  unit          text NOT NULL,  -- 'm' | 'un' | 'cx'
  category      text NOT NULL,  -- 'equipment' | 'supply'
  unit_cost     numeric,
  min_stock     numeric DEFAULT 0,
  created_at    timestamptz DEFAULT now()
);

-- Estoques (central + vans)
CREATE TABLE stock_locations (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,  -- 'Almoxarifado Central' | 'Estoque - [Nome Técnico]'
  type          text NOT NULL,  -- 'warehouse' | 'tecnico'
  technician_id uuid REFERENCES auth.users(id),  -- null para almoxarifado central
  created_at    timestamptz DEFAULT now()
);

-- Movimentações de estoque
CREATE TABLE stock_movements (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id      uuid REFERENCES products(id),
  from_location   uuid REFERENCES stock_locations(id),  -- null em entradas de NF
  to_location     uuid REFERENCES stock_locations(id),  -- null em baixas
  quantity        numeric NOT NULL,
  movement_type   text NOT NULL,  -- 'entry' | 'transfer' | 'consumption'
  service_order_id uuid REFERENCES service_orders(id),
  project_id      uuid REFERENCES projects(id),
  created_by      uuid REFERENCES auth.users(id),
  notes           text,
  created_at      timestamptz DEFAULT now()
);

-- Saldos por localização (view ou tabela materializada)
CREATE VIEW stock_balances AS
  SELECT product_id, to_location AS location_id, SUM(quantity) as balance
  FROM stock_movements GROUP BY product_id, to_location;
```

### 13.6 Fluxo de Execução e Encerramento de OS — PWA do Técnico

Este tópico define o passo a passo do ciclo de vida de uma OS na perspectiva do técnico de campo. É a especificação de UX que guiará a evolução do PWA mobile na Fase 6.

**Estágio 1 — Início da Execução**

- O técnico visualiza a OS com status `in_progress` (agendada e aceita)
- Ao clicar em **"Iniciar Execução"**, o status da OS muda para `in_progress` (fase de campo)
- A tela exibe os dados da OS em modo consulta: descrição, endereço, cliente, checklist — sem formulários ativos
- Não há ação bloqueante; o técnico executa o serviço fisicamente

**Estágio 2 — Finalizar OS (Check-out Obrigatório)**

Ao término do trabalho físico, o técnico toca em **"Finalizar OS"**. Isso abre um fluxo guiado de check-out em 4 passos sequenciais, todos obrigatórios antes da conclusão:

**Passo A — Relatório Técnico**
- Campo de texto longo para o técnico digitar o **parecer técnico**: descrição do serviço executado, problemas encontrados e solução aplicada
- Salvo em `service_orders.execution_notes`

**Passo B — Evidências Fotográficas**
- Interface de upload de uma ou mais fotos do serviço concluído (câmera ou galeria)
- Imagens enviadas para o **Supabase Storage** (bucket `os-photos`)
- URLs salvas em `service_orders.photos_urls` (array)

**Passo C — Baixa de Materiais**
- Técnico informa os itens do seu **Estoque do Técnico** que foram consumidos na OS
- Para insumos: informa quantidade utilizada
- Para bobinas de cabo: informa metragem consumida (sistema recalcula saldo restante)
- Gera `stock_movements` do tipo `consumption` vinculados à OS e ao projeto

**Passo D — Assinatura Digital do Cliente**
- Canvas touch no dispositivo para o cliente assinar presencialmente
- Assinatura salva como imagem no **Supabase Storage** (bucket `os-signatures`)
- URL salva em `service_orders.signature_url`

**Conclusão**
- Após submissão do check-out completo (Passos A–D), a OS é sincronizada
- Status muda para `completed` e `completed_at` é preenchido
- A OS desaparece da lista ativa do técnico

---

### 13.7 Visualização Interna de OS — Painel Web (Dossiê da OS)

Usuários internos com permissão (Gestor e Engenharia) poderão abrir um modal de **"Dossiê da OS"** ao clicar em uma OS com status `completed` — seja na lista de OSs de uma fase (`PhaseDetailsSheet`) ou na tela de agendamento.

**Conteúdo do Dossiê:**

| Seção | Conteúdo |
|---|---|
| **Cabeçalho** | Número da OS, título, técnico responsável, data de execução |
| **Parecer Técnico** | Texto de `execution_notes` exibido em área de leitura |
| **Grade de Evidências** | Grid de miniaturas clicáveis das fotos de `photos_urls` (lightbox de imagem ampliada) |
| **Materiais Consumidos** | Lista dos `stock_movements` vinculados à OS com nome do item, quantidade e custo unitário |
| **Assinatura do Cliente** | Imagem da assinatura digital de `signature_url` exibida em bloco dedicado |

**Regras de acesso:**
- Modal disponível apenas para OS com `status = 'completed'`
- Acesso restrito a roles: `gestor` e `engenharia`
- Componente: `OsDossierModal` — vive no componente pai (Regra 5), nunca dentro de loops

---

## 14. Decisões de Arquitetura Documentadas

| Decisão | Escolha | Motivo |
|---|---|---|
| DnD library | `@dnd-kit` | Acessível, sem dependências pesadas, suporte a keyboard |
| Sheets customizados | Sem shadcn Sheet | Evitar conflito de z-index com DragOverlay |
| Optimistic UI | `useOptimistic` (React 19) | Nativo, sem biblioteca extra |
| Select component | shadcn Select (Base UI) | Acessível, funciona com react-hook-form via Controller |
| Server Actions | Next.js nativo | Sem API routes desnecessárias, simplifica mutações |
| Validação dupla | Zod client + server | Segurança: nunca confiar apenas no cliente |
| NULL vs empty string | `cleanEmptyStrings()` | PostgreSQL: campos opcionais devem ser NULL, não "" |
| Dialog component | `@base-ui/react/dialog` | Projeto usa Base UI, não Radix — sem `@radix-ui/react-dialog` |
| Budget de Obra | `projects.budget` sempre null | Privacidade: valor da venda (CRM) não exposto à Engenharia |
| Orçamento operacional | `project_phases.estimated_cost` | Engenharia define custo por fase; total calculado em runtime |
| Agenda | `tech_capacities` (escala explícita) | Grid não gera linhas automáticas — gestor controla disponibilidade |
| Realtime | Merge granular via `payload.new` | Preserva JOINs locais não presentes no payload do Realtime |
| Push policy | Somente Jhoni (humano) | Evita bloqueios de permissão Hobby team na Vercel |

---

## 15. Fase 7 — Financeiro 📋 Planejada

**Objetivo:** Dar ao time financeiro visibilidade sobre o fluxo de caixa operacional e permitir a análise de rentabilidade real por obra, cruzando dados do CRM com os custos apurados pela Engenharia.

**Branch a ser criada:** `feature/fase-7-financeiro`

### 15.1 Contas a Pagar / Receber

- Gestão do fluxo de caixa operacional da empresa
- **Contas a Receber:** lançamentos vinculados a clientes e obras (integração com `deals.value` como base do faturamento)
- **Contas a Pagar:** lançamentos de despesas operacionais, fornecedores, salários
- Controle de status: `pendente` · `pago` · `vencido` · `cancelado`
- Filtros por período, categoria, cliente e status

### 15.2 DRE de Obra (Dashboard de Rentabilidade)

O módulo financeiro terá um painel de **DRE por Obra** que cruza três fontes de dados para apurar o lucro real de cada projeto:

| Fonte de Dados | Campo | Descrição |
|---|---|---|
| CRM | `deals.value` | Valor fechado com o cliente (receita bruta da obra) |
| Estoque (Fase 6) | `stock_movements` (consumption) | Custo dos materiais consumidos nas OSs da obra |
| Engenharia | `project_phases.estimated_cost` | Custo operacional estimado por fase |

**Cálculo do lucro real:**
```
Lucro Real = deals.value − Σ(materiais consumidos) − Σ(custo por OS/fase)
```

- Dashboard visual com gráficos de barras: receita vs. custo vs. lucro por obra
- Drill-down por fase e por OS
- Exportação de relatório PDF/CSV por obra

### 15.3 Regras de Privacidade Financeira (Imutável)

- `deals.value` permanece visível **apenas** para `gestor` e `financeiro` — nunca para `engenharia`, `comercial` ou `tecnico`
- `projects.budget` continua sendo `null` na criação de obras (ver Seção 9 — Módulo Obras)
- O DRE de Obra é acessível exclusivamente para `gestor` e `financeiro`

---

## 16. Fase 8 — Portal do Cliente (Visão BI) 📋 Planejada

**Objetivo:** Oferecer ao cliente final um portal de transparência estritamente operacional — sem exposição de nenhum dado financeiro interno — para acompanhamento do avanço da sua obra e acesso ao histórico de serviços executados.

**Branch a ser criada:** `feature/fase-8-portal-cliente`

**Role de acesso:** `cliente` (já presente no ENUM `user_role`; não atribuível via UI atual)

**Rota:** `src/app/(cliente)/` — grupo de rotas isolado, layout sem Sidebar do painel interno

> ⚠️ **Restrição absoluta:** O portal do cliente é ESTRITAMENTE OPERACIONAL. É terminantemente proibido exibir qualquer dado financeiro: valores de deals, orçamentos, custos de materiais ou margens de lucro.

### 16.1 Painel de Status da Obra

- Visão geral do projeto do cliente: nome, status atual, datas previstas
- **Gráfico de progresso das fases:** barra de avanço por fase (`project_phases`) com status visual (`pendente` · `em andamento` · `concluída`)
- Indicadores de conclusão: % de fases concluídas, % de OSs concluídas
- Linha do tempo: datas de início e fim planejadas vs. executadas por fase

### 16.2 Histórico de Ordens de Serviço

- Lista de todas as OSs concluídas (`status = 'completed'`) vinculadas à obra do cliente
- Acesso ao **Relatório de Serviço** de cada OS, contendo:
  - Título e descrição da OS
  - Data e hora de execução
  - **Parecer Técnico** (`execution_notes`)
  - **Grade de Fotos** de evidência (`photos_urls`)
  - **Assinatura Digital** do próprio cliente (`signature_url`) — confirmação visual do aceite no local

### 16.3 Regras de Acesso do Portal

| Regra | Detalhe |
|---|---|
| Autenticação | Login via Supabase Auth com role `cliente` |
| Isolamento de dados | Cliente só visualiza obras vinculadas ao seu `company_id` — RLS obrigatória no banco |
| Sem acesso ao painel | Role `cliente` não é incluído em `PAINEL_ROLES` — redirect para `/(cliente)` no login |
| Dados proibidos | `deals.value`, `projects.budget`, `project_phases.estimated_cost`, qualquer dado de custo |

---

## 17. Épicos Fora do Escopo Atual

- **Planta Interativa:** Importação de planta com demarcação de equipamentos. Fase indeterminada.
- **App Mobile Nativo:** PWA cobre o curto/médio prazo. Fase indeterminada.
- **Integração Fiscal:** NF-e, NFS-e. Fase indeterminada.
- **Offline-First completo:** Service Workers + IndexedDB. Fase indeterminada.

---

## 18. Segurança, Privacidade e LGPD 🔒

**Branch:** `security/lgpd-compliance` | **Aprovado em:** 2026-03-23

### 18.1 Responsabilidade Jurídica

| Parte | Papel LGPD | Obrigações |
|---|---|---|
| **NOXCOM** | **Controlador de Dados** | Define finalidade e bases legais; responde ao titular de dados (Art. 5 VI) |
| **Tallpa Solutions** | **Operador de Dados** | Processa dados em nome da NOXCOM; vinculada por DPA (Art. 28); responde por vazamentos causados por culpa própria |

**DPA obrigatório:** Contrato de Processamento de Dados assinado entre Tallpa ↔ NOXCOM e referência ao DPA público do Supabase (supabase.com/privacy).

### 18.2 Mapa de Dados Sensíveis

| Tabela | Dado Sensível | Categoria LGPD |
|---|---|---|
| `profiles` | full_name, phone | PII |
| `companies` | cnpj, cpf, email, phone, address | PII + Dado Fiscal |
| `contacts` | name, email, phone | PII |
| `service_orders` | signature_url, latitude, longitude | Biométrico + Localização |
| `os_photos` | photo_url, latitude, longitude | Imagem + Localização |
| `financial_transactions` | amount, supplier_name, receipt_url | Financeiro |
| `technician_hours` | hourly_rate | Dado Trabalhista |
| `deal_activities` | description | Dado Comercial Sensível |

### 18.3 Diretrizes Técnicas Aprovadas

#### RLS (Row Level Security)
- **Proibido:** políticas `USING (true)` ou `USING (auth.role() = 'authenticated')` — exposição indiscriminada.
- **Obrigatório:** filtros por `get_user_role()` com allowlist de roles, e filtro por `auth.uid()` onde aplicável.
- **Técnico:** só vê suas próprias OSs, fotos e movimentações — nunca dados de outros técnicos.
- **Suporte (Tallpa):** role `'suporte'` com acesso SELECT em tabelas operacionais; **sem acesso a** `financial_transactions`, `technician_hours`, `deals.value`. CPF/CNPJ mascarados (`****`) no frontend.

#### Criptografia (Supabase Vault — pgsodium)
- Campos a criptografar: `service_orders.signature_url`, `financial_transactions.receipt_url`, `companies.cpf`.
- Chaves gerenciadas pelo Vault (nunca em código ou variáveis de ambiente).
- Views descriptografadas para uso interno — código existente não muda.

#### Logs de Auditoria ✅ Sprint 2 Concluído
- Tabela `audit_log` (INSERT-only por RLS): registra who/what/when/old_data/new_data.
- Triggers ativos (via `fn_audit_log_trigger` SECURITY DEFINER): `service_orders`, `profiles`, `companies`, `deals`, `consent_records`.
- Trigger `financial_transactions` — pendente (tabela ainda não existe; adicionar no Sprint 3 / Fase 7).
- Retenção: **5 anos** (interesse legítimo + defesa judicial).

#### Consentimento (LGPD Art. 7 I) ✅ Sprint 2 Concluído
- Tabela `consent_records`: registra consentimento para GPS, fotos e assinatura.
- `ConsentDialog` (bottom sheet mobile): 2 checkboxes obrigatórios antes de "Concluir Serviço" — registra `photo_upload` + `signature` via `recordConsent()`.
- Checkbox de aceite para GPS (`gps_location`) — pendente (Sprint 3, junto ao upload de fotos real).

#### Retenção e Purge (LGPD Art. 15)
| Dado | Retenção | Base Legal |
|---|---|---|
| OSs concluídas | 5 anos | Obrigação contratual |
| Fotos de evidência | 2 anos | Interesse legítimo |
| Assinaturas digitais | 5 anos | Obrigação contratual |
| Dados financeiros | 10 anos | Obrigação legal |
| Perfis inativos (soft delete) | 90 dias → purge | Minimização |
| Logs de auditoria | 5 anos | Interesse legítimo |
| GPS/localização | 90 dias após conclusão da OS | Consentimento |

- Função `fn_purge_deleted_records()` — agendada via pg_cron ou Supabase Edge Function.

#### Mascaramento para Homologação
- Script `staging_anonymize.sql` — anonimiza dump de produção antes de restaurar em staging.
- Equipe de desenvolvimento **nunca** acessa dados reais de clientes NOXCOM.
- Processo: `pg_dump` produção → restaurar staging → executar anonymize → uso da equipe.

#### Direitos dos Titulares (LGPD Art. 18)
- Endpoint `GET /api/privacy/export` — exporta todos os dados do usuário autenticado (DSAR).
- Endpoint `POST /api/privacy/delete` — solicita exclusão dos dados (soft delete → purge em 90 dias).
- Dados pessoais de OS anonimizados no purge (signature_url → null, GPS → null, notas → `[DADOS REMOVIDOS — LGPD]`).

#### Storage Buckets
- Buckets `os-photos` e `os-signatures`: **privados** com RLS (nunca URLs públicas permanentes).
- Signed URLs com expiração de **1 hora** para acesso temporário autorizado.

#### Headers de Segurança HTTP
- X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, CSP em `next.config.ts`.

#### Procedimento de Incidentes
- Notificação à ANPD em até **72 horas** após confirmação do incidente.
- Comunicação ao titular afetado o mais breve possível.
- Registro do incidente em `audit_log` com campo `action = 'BREACH'`.

### 18.4 Role de Suporte — Perfil Tallpa

O role `suporte` é exclusivo para a equipe de manutenção da Tallpa Solutions:
- **Acesso:** Painel web — página dedicada `/suporte` + visualização somente-leitura de OSs e projetos.
- **Bloqueios absolutos:** `financial_transactions`, `technician_hours`, CPF, CNPJ completo (mascarados no frontend).
- **Auditoria:** todas as ações do role `suporte` são registradas em `audit_log`.
- **Criação:** via `adminClient.auth.admin.createUser` + `profiles.role = 'suporte'` (somente por gestor Tallpa).

### 18.5 Cronograma de Implementação

#### Pré-execução
- [x] PRD.md atualizado com Seção 18
- [x] `git checkout -b security/lgpd-compliance` (baseada em main)

#### Sprint 1 — CRÍTICO ✅ Concluída e aplicada em produção (2026-03-23)

**D1-A — Endurecimento das Actions (TypeScript):**
- [x] `src/modules/crm/actions.ts` — role guards (`getCrmCaller()`) em createCompany, createDeal, updateDeal, deleteDeal
- [x] `src/modules/crm/actions.ts` — role guard adicionado em `createDealActivity` (gap de segurança corrigido — refatorado para usar `getCrmCaller()`)
- [x] `src/modules/team/actions.ts` — role guard em toggleMemberStatus (`["gestor", "admin"]`)
- [x] `src/modules/projects/actions.ts` — role guards (`getProjectsCaller()`) nas 4 actions de mutação
- [x] `src/modules/fsm/actions.ts` — role guard em createServiceOrder (`["gestor", "engenharia", "admin"]`)
- [x] `npm run build` — ✓ Compiled successfully (zero erros de TypeScript)

**D1-B — Endurecimento do Banco (SQL):**
- [x] `security_rls_hardening.sql` v2 gerado — corrige `assigned_to` (coluna real em produção)
- [x] Aplicado no Supabase em produção ✅

> **Correção aplicada no SQL (v2):** A primeira versão do `security_rls_hardening.sql` usava `service_orders.technician_id` (nome do design). A v2 corrige para `service_orders.assigned_to` (coluna real em produção). Ver tabela de discrepâncias na Seção 13.0.

#### Sprint 2 — ALTO ✅ Concluído e commitado (branch security/sprint-2, 2026-03-23)

**D2-A — SQL (aplicar no Supabase SQL Editor):**
- [x] `security_audit_log.sql` — tabela `audit_log` INSERT-only + RLS + `fn_audit_log_trigger` (SECURITY DEFINER) + triggers em `service_orders`, `profiles`, `companies`, `deals`
- [x] `security_consent.sql` — tabela `consent_records` + RLS (técnico/gestor/admin) + trigger de auditoria (depende de security_audit_log.sql)

**D2-B — TypeScript:**
- [x] `src/app/(painel)/layout.tsx` — `'suporte'` adicionado ao `PAINEL_ROLES`
- [x] `src/components/layout/Sidebar.tsx` — `suporte: ["/", "/suporte"]` em `ROLE_NAV_ACCESS` + navItem Headphones
- [x] `src/app/(painel)/suporte/page.tsx` — dashboard somente-leitura (KPIs OSs, projetos, técnicos ativos — sem dados financeiros)
- [x] `src/modules/mobile/actions.ts` — `+recordConsent()` — registra consentimento LGPD Art. 7 I
- [x] `src/modules/mobile/AgendaMobile.tsx` — `ConsentDialog` (bottom sheet) com 2 checkboxes obrigatórios antes de "Concluir Serviço"
- [x] `src/app/api/privacy/export/route.ts` — `GET /api/privacy/export` — DSAR endpoint com `Content-Disposition: attachment`
- [x] `npm run build` — ✓ Compiled successfully (zero erros TypeScript)

> **Pendência de aplicação:** `security_audit_log.sql` e `security_consent.sql` devem ser executados manualmente no Supabase SQL Editor antes do push (nesta ordem).

#### Sprint 3 — MÉDIO
- [ ] `security_encryption.sql` — Supabase Vault (pgsodium) + views descriptografadas
- [ ] `security_inventory_trigger.sql` — trigger atomicidade stock_movements→inventory_stock
- [ ] `security_data_retention.sql` — função fn_purge_deleted_records
- [ ] `src/modules/inventory/actions.ts` — remover UPSERT manual pós-trigger
- [ ] `src/app/api/privacy/delete/route.ts` — endpoint direito ao esquecimento
- [ ] `next.config.ts` — headers de segurança HTTP
- [ ] `staging_anonymize.sql` — script anonimização staging

#### Sprint 4 — BAIXO (configurações externas)
- [ ] Configurar rate limiting no Supabase Auth Dashboard (5 tentativas/15min por IP)
- [ ] Configurar Storage Buckets (os-photos, os-signatures) como privados com RLS
- [ ] Documentar DPA Tallpa↔NOXCOM e Tallpa↔Supabase
- [ ] Documentar Incident Response Procedure

---
