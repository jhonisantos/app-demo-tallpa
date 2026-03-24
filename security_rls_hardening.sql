-- ═══════════════════════════════════════════════════════════════════════════
-- NOXCOM ERP — Security Sprint 1: RLS Hardening
-- Branch: security/lgpd-compliance
-- Criado em: 2026-03-23 | Corrigido em: 2026-03-23
-- Arquiteto: Tallpa Solutions
-- Conformidade: LGPD (Lei nº 13.709/2018)
--
-- NOTA DE COLUNA CRÍTICA:
--   service_orders.assigned_to  → coluna real em produção (FK para auth.users.id)
--   tech_capacities.technician_id → coluna real (criada em create_tech_capacities_table.sql)
--   agenda_blocks.technician_id   → coluna real (PRD Seção 6)
--   O arquivo database_schema.sql na raiz é design parcial com nomes diferentes.
--
-- INSTRUÇÕES: Executar no Supabase SQL Editor do projeto de PRODUÇÃO.
-- Este script é idempotente (DROP IF EXISTS antes de cada CREATE).
-- Testar no Supabase Studio via "RLS Simulator" após aplicar.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── STEP 0: Verificação de pré-requisito ────────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc WHERE proname = 'get_user_role'
  ) THEN
    RAISE EXCEPTION 'Função get_user_role() não encontrada. Aplique database_schema.sql primeiro.';
  END IF;
END;
$$;


-- ═══════════════════════════════════════════════════════════════════════════
-- D1-B: CORRIGIR RLS DE os_photos
-- Problema: técnico vê TODAS as fotos, incluindo as de outros técnicos.
--           Expõe coordenadas GPS e imagens de OSs alheias.
-- Correção: filtrar por OS atribuída ao técnico via service_orders.assigned_to
-- ═══════════════════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS photos_tecnico_select ON public.os_photos;

CREATE POLICY photos_tecnico_select ON public.os_photos
  FOR SELECT
  USING (
    get_user_role() = 'tecnico'
    AND service_order_id IN (
      SELECT id FROM public.service_orders
      WHERE assigned_to = auth.uid()   -- ← coluna correta em produção
    )
  );

-- Suporte Tallpa: SELECT (visibilidade operacional — monitoramento de OSs)
DROP POLICY IF EXISTS photos_suporte_select ON public.os_photos;

CREATE POLICY photos_suporte_select ON public.os_photos
  FOR SELECT
  USING (get_user_role() = 'suporte');


-- ═══════════════════════════════════════════════════════════════════════════
-- D1-C: CORRIGIR RLS DE deal_activities
-- Problema: políticas abertas para TODOS os usuários autenticados.
--           Notas privadas de negociação visíveis para técnicos e outros roles.
-- Correção: restringir a gestor, comercial e admin.
-- ═══════════════════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "Usuários autenticados podem ver todas as atividades das oportunidades" ON public.deal_activities;
DROP POLICY IF EXISTS "Usuários autenticados podem inserir atividades" ON public.deal_activities;
DROP POLICY IF EXISTS "Usuários autenticados podem editar atividades" ON public.deal_activities;
DROP POLICY IF EXISTS "Usuários autenticados podem deletar atividades" ON public.deal_activities;

-- SELECT: gestor, comercial, admin
DROP POLICY IF EXISTS da_crm_select ON public.deal_activities;
CREATE POLICY da_crm_select ON public.deal_activities
  FOR SELECT
  USING (get_user_role() IN ('admin', 'gestor', 'comercial'));

-- INSERT: gestor, comercial, admin — com user_id = chamador (Regra de autoria)
DROP POLICY IF EXISTS da_crm_insert ON public.deal_activities;
CREATE POLICY da_crm_insert ON public.deal_activities
  FOR INSERT
  WITH CHECK (
    get_user_role() IN ('admin', 'gestor', 'comercial')
    AND user_id = auth.uid()
  );

-- UPDATE: gestor/admin podem editar qualquer uma; comercial só as próprias
DROP POLICY IF EXISTS da_crm_update ON public.deal_activities;
CREATE POLICY da_crm_update ON public.deal_activities
  FOR UPDATE
  USING (
    get_user_role() IN ('admin', 'gestor')
    OR (get_user_role() = 'comercial' AND user_id = auth.uid())
  );

-- DELETE: gestor/admin qualquer; comercial só as próprias
DROP POLICY IF EXISTS da_crm_delete ON public.deal_activities;
CREATE POLICY da_crm_delete ON public.deal_activities
  FOR DELETE
  USING (
    get_user_role() IN ('admin', 'gestor')
    OR (get_user_role() = 'comercial' AND user_id = auth.uid())
  );


-- ═══════════════════════════════════════════════════════════════════════════
-- D1-D: CORRIGIR RLS DE tech_capacities
-- Problema: USING (true) — todo usuário autenticado vê/modifica escala de todos.
-- Correção: gestores/engenharia gerenciam; técnico só vê a própria escala.
-- Coluna: tech_capacities.technician_id (coluna real — criada em create_tech_capacities_table.sql)
-- ═══════════════════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "authenticated pode gerenciar capacidades" ON public.tech_capacities;

-- Gestores e engenharia: acesso total
DROP POLICY IF EXISTS tc_managers_all ON public.tech_capacities;
CREATE POLICY tc_managers_all ON public.tech_capacities
  FOR ALL
  USING (get_user_role() IN ('admin', 'gestor', 'engenharia'))
  WITH CHECK (get_user_role() IN ('admin', 'gestor', 'engenharia'));

-- Técnico: SELECT somente da própria linha de escala
DROP POLICY IF EXISTS tc_tecnico_select ON public.tech_capacities;
CREATE POLICY tc_tecnico_select ON public.tech_capacities
  FOR SELECT
  USING (
    get_user_role() = 'tecnico'
    AND technician_id = auth.uid()   -- ← tech_capacities.technician_id é coluna real
  );

-- Suporte Tallpa: SELECT (diagnóstico de disponibilidade)
DROP POLICY IF EXISTS tc_suporte_select ON public.tech_capacities;
CREATE POLICY tc_suporte_select ON public.tech_capacities
  FOR SELECT
  USING (get_user_role() = 'suporte');


-- ═══════════════════════════════════════════════════════════════════════════
-- D1-E: CORRIGIR RLS DE contacts (restrição de técnicos)
-- Problema: técnicos veem TODOS os contatos de TODAS as empresas.
-- Correção: técnico só vê contatos das empresas cujas OSs estão atribuídas a ele.
-- Coluna de vínculo: service_orders.assigned_to (coluna real em produção)
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'contacts'
  ) THEN
    DROP POLICY IF EXISTS contacts_tecnico_select ON public.contacts;

    EXECUTE '
      CREATE POLICY contacts_tecnico_select ON public.contacts
        FOR SELECT
        USING (
          get_user_role() = ''tecnico''
          AND company_id IN (
            SELECT DISTINCT company_id
            FROM public.service_orders
            WHERE assigned_to = auth.uid()   -- coluna correta em produção
              AND company_id IS NOT NULL
          )
        )
    ';

    DROP POLICY IF EXISTS contacts_suporte_select ON public.contacts;

    EXECUTE '
      CREATE POLICY contacts_suporte_select ON public.contacts
        FOR SELECT
        USING (get_user_role() = ''suporte'')
    ';
  END IF;
END;
$$;


-- ═══════════════════════════════════════════════════════════════════════════
-- D1-F: ROLE DE SUPORTE TALLPA
-- Adiciona 'suporte' ao ENUM user_role e cria políticas SELECT-only.
-- RESTRIÇÕES ABSOLUTAS: sem acesso a financial_transactions, technician_hours,
-- deals.value nem deal_activities.
-- ═══════════════════════════════════════════════════════════════════════════

-- Adicionar role 'suporte' ao ENUM (idempotente)
DO $$
BEGIN
  ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'suporte';
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN others THEN NULL;
END;
$$;

-- Suporte: SELECT em service_orders (monitoramento operacional)
DROP POLICY IF EXISTS so_suporte_select ON public.service_orders;
CREATE POLICY so_suporte_select ON public.service_orders
  FOR SELECT
  USING (get_user_role() = 'suporte');

-- Suporte: SELECT em projects
DROP POLICY IF EXISTS projects_suporte_select ON public.projects;
CREATE POLICY projects_suporte_select ON public.projects
  FOR SELECT
  USING (get_user_role() = 'suporte');

-- Suporte: SELECT em project_phases
DROP POLICY IF EXISTS project_phases_suporte_select ON public.project_phases;
CREATE POLICY project_phases_suporte_select ON public.project_phases
  FOR SELECT
  USING (get_user_role() = 'suporte');

-- Suporte: SELECT em companies (CPF/CNPJ mascarados no frontend)
DROP POLICY IF EXISTS companies_suporte_select ON public.companies;
CREATE POLICY companies_suporte_select ON public.companies
  FOR SELECT
  USING (get_user_role() = 'suporte');

-- Suporte: SELECT em profiles (identificar técnicos e equipe)
DROP POLICY IF EXISTS profiles_suporte_select ON public.profiles;
CREATE POLICY profiles_suporte_select ON public.profiles
  FOR SELECT
  USING (get_user_role() = 'suporte');

-- Suporte: SELECT em agenda_blocks (diagnóstico de agenda)
-- agenda_blocks.technician_id é coluna real (PRD Seção 6)
DROP POLICY IF EXISTS agenda_blocks_suporte_select ON public.agenda_blocks;
CREATE POLICY agenda_blocks_suporte_select ON public.agenda_blocks
  FOR SELECT
  USING (get_user_role() = 'suporte');

-- NOTA DE SEGURANÇA: suporte NÃO tem política em:
--   financial_transactions  → bloqueado (sem política = negado pelo RLS)
--   technician_hours        → bloqueado
--   deals                   → bloqueado (acessa via service_orders/projects apenas)
--   deal_activities         → bloqueado


-- ═══════════════════════════════════════════════════════════════════════════
-- VERIFICAÇÃO FINAL — lista as políticas criadas por este script
-- ═══════════════════════════════════════════════════════════════════════════

SELECT
  tablename,
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE policyname IN (
  'photos_tecnico_select',
  'photos_suporte_select',
  'da_crm_select',
  'da_crm_insert',
  'da_crm_update',
  'da_crm_delete',
  'tc_managers_all',
  'tc_tecnico_select',
  'tc_suporte_select',
  'so_suporte_select',
  'projects_suporte_select',
  'project_phases_suporte_select',
  'companies_suporte_select',
  'profiles_suporte_select',
  'agenda_blocks_suporte_select'
)
ORDER BY tablename, policyname;

-- Resultado esperado: até 15 linhas (menos se contacts não existir)
