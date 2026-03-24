-- ═══════════════════════════════════════════════════════════════
-- NOXCOM ERP — Sprint 2 LGPD: Trilha de Auditoria
-- security_audit_log.sql
-- Executar ANTES de security_consent.sql (cria fn_audit_log_trigger)
-- ═══════════════════════════════════════════════════════════════

-- STEP 0: pré-requisito idêntico ao security_rls_hardening.sql
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_user_role') THEN
    RAISE EXCEPTION 'Função get_user_role() não encontrada. Aplique database_schema.sql primeiro.';
  END IF;
END;
$$;

-- ─────────────────────────────────────────────────────────────
-- TABELA: audit_log
-- INSERT-only por design (DELETE e UPDATE bloqueados por RLS).
-- Serve como trilha imutável de auditoria para conformidade LGPD.
-- Retenção: 5 anos (interesse legítimo + defesa judicial).
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.audit_log (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name   TEXT        NOT NULL,
  record_id    UUID        NOT NULL,
  action       TEXT        NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  old_data     JSONB,                  -- NULL em INSERT
  new_data     JSONB,                  -- NULL em DELETE
  changed_by   UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  changed_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.audit_log IS
  'Trilha de auditoria LGPD — INSERT-only. DELETE/UPDATE bloqueados por RLS. Retenção: 5 anos.';
COMMENT ON COLUMN public.audit_log.old_data IS 'Estado anterior do registro (NULL em INSERT).';
COMMENT ON COLUMN public.audit_log.new_data IS 'Estado novo do registro (NULL em DELETE).';
COMMENT ON COLUMN public.audit_log.changed_by IS 'auth.uid() do usuário que executou a operação.';

-- Índices de suporte para consultas do gestor
CREATE INDEX IF NOT EXISTS idx_audit_log_table_record
  ON public.audit_log (table_name, record_id);

CREATE INDEX IF NOT EXISTS idx_audit_log_changed_by
  ON public.audit_log (changed_by);

CREATE INDEX IF NOT EXISTS idx_audit_log_changed_at
  ON public.audit_log (changed_at DESC);

-- ─────────────────────────────────────────────────────────────
-- RLS: audit_log
-- INSERT: qualquer usuário autenticado (necessário para triggers)
-- SELECT: apenas gestor e admin
-- UPDATE/DELETE: bloqueados (sem política = negado com RLS ativo)
-- ─────────────────────────────────────────────────────────────
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS audit_log_insert ON public.audit_log;
CREATE POLICY audit_log_insert ON public.audit_log
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS audit_log_gestor_select ON public.audit_log;
CREATE POLICY audit_log_gestor_select ON public.audit_log
  FOR SELECT
  USING (get_user_role() IN ('gestor', 'admin'));

-- NOTA: Não há política para UPDATE ou DELETE.
-- Com RLS habilitado, ausência de política = acesso negado.
-- Isso garante imutabilidade da trilha de auditoria.

-- ─────────────────────────────────────────────────────────────
-- FUNÇÃO: fn_audit_log_trigger
-- SECURITY DEFINER: executa com privilégios do owner da função
-- (necessário para garantir INSERT na audit_log mesmo quando
-- o usuário tem permissões restritas por RLS)
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_audit_log_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_log (table_name, record_id, action, old_data, new_data, changed_by)
    VALUES (TG_TABLE_NAME, NEW.id, 'INSERT', NULL, to_jsonb(NEW), auth.uid());

  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.audit_log (table_name, record_id, action, old_data, new_data, changed_by)
    VALUES (TG_TABLE_NAME, NEW.id, 'UPDATE', to_jsonb(OLD), to_jsonb(NEW), auth.uid());

  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.audit_log (table_name, record_id, action, old_data, new_data, changed_by)
    VALUES (TG_TABLE_NAME, OLD.id, 'DELETE', to_jsonb(OLD), NULL, auth.uid());
  END IF;

  RETURN NULL; -- AFTER trigger: retorno ignorado pelo PostgreSQL
END;
$$;

COMMENT ON FUNCTION public.fn_audit_log_trigger() IS
  'Trigger genérica de auditoria LGPD. SECURITY DEFINER garante INSERT na audit_log independente do RLS do usuário.';

-- ─────────────────────────────────────────────────────────────
-- TRIGGERS: tabelas com dados pessoais sensíveis (LGPD Art. 5)
-- ─────────────────────────────────────────────────────────────

-- service_orders: mudanças de status, assinatura, GPS
DROP TRIGGER IF EXISTS trg_audit_service_orders ON public.service_orders;
CREATE TRIGGER trg_audit_service_orders
  AFTER INSERT OR UPDATE OR DELETE ON public.service_orders
  FOR EACH ROW EXECUTE FUNCTION public.fn_audit_log_trigger();

-- profiles: mudança de role (crítico para RBAC)
DROP TRIGGER IF EXISTS trg_audit_profiles ON public.profiles;
CREATE TRIGGER trg_audit_profiles
  AFTER INSERT OR UPDATE OR DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.fn_audit_log_trigger();

-- companies: dados fiscais (CNPJ, endereço)
DROP TRIGGER IF EXISTS trg_audit_companies ON public.companies;
CREATE TRIGGER trg_audit_companies
  AFTER INSERT OR UPDATE OR DELETE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.fn_audit_log_trigger();

-- deals: dados comerciais sensíveis (valor, estágio)
DROP TRIGGER IF EXISTS trg_audit_deals ON public.deals;
CREATE TRIGGER trg_audit_deals
  AFTER INSERT OR UPDATE OR DELETE ON public.deals
  FOR EACH ROW EXECUTE FUNCTION public.fn_audit_log_trigger();

-- NOTA: Trigger em consent_records será criado em security_consent.sql
-- (depende da tabela consent_records que ainda não existe aqui)

-- ─────────────────────────────────────────────────────────────
-- VERIFICAÇÃO
-- Execute após aplicar este arquivo:
-- SELECT tablename FROM pg_tables WHERE tablename = 'audit_log';
--   → Deve retornar 1 linha
-- SELECT policyname FROM pg_policies WHERE tablename = 'audit_log';
--   → Deve retornar: audit_log_insert, audit_log_gestor_select
-- SELECT trigger_name FROM information_schema.triggers WHERE trigger_name LIKE 'trg_audit_%';
--   → Deve retornar 4 triggers (os 4 criados aqui; +1 em security_consent.sql)
-- ─────────────────────────────────────────────────────────────
