-- ═══════════════════════════════════════════════════════════════
-- NOXCOM ERP — Sprint 2 LGPD: Registros de Consentimento
-- security_consent.sql
-- Executar APÓS security_audit_log.sql (usa fn_audit_log_trigger)
-- ═══════════════════════════════════════════════════════════════

-- STEP 0: verificar pré-requisitos
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_user_role') THEN
    RAISE EXCEPTION 'Função get_user_role() não encontrada. Aplique database_schema.sql primeiro.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'fn_audit_log_trigger') THEN
    RAISE EXCEPTION 'Função fn_audit_log_trigger() não encontrada. Aplique security_audit_log.sql primeiro.';
  END IF;
END;
$$;

-- ─────────────────────────────────────────────────────────────
-- TABELA: consent_records
-- Registra consentimento explícito dos técnicos para coleta de
-- GPS, fotos e assinatura digital (LGPD Art. 7 I).
-- UPDATE/DELETE bloqueados — registro imutável de consentimento.
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.consent_records (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  consent_type     TEXT        NOT NULL CHECK (consent_type IN ('gps_location', 'photo_upload', 'signature')),
  consent_given    BOOLEAN     NOT NULL,
  service_order_id UUID        REFERENCES public.service_orders(id) ON DELETE SET NULL,
  ip_address       TEXT,       -- evidência LGPD (opcional)
  user_agent       TEXT,       -- evidência LGPD (opcional)
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.consent_records IS
  'Registros de consentimento LGPD (Art. 7 I). INSERT-only por RLS. Retenção: duração do contrato + 5 anos.';
COMMENT ON COLUMN public.consent_records.consent_type IS
  'gps_location: geolocalização GPS; photo_upload: envio de fotos; signature: assinatura digital do cliente.';
COMMENT ON COLUMN public.consent_records.consent_given IS
  'true = consentimento concedido; false = consentimento recusado (registrar recusa também é obrigatório).';

-- Índices
CREATE INDEX IF NOT EXISTS idx_consent_user_id
  ON public.consent_records (user_id);

CREATE INDEX IF NOT EXISTS idx_consent_service_order
  ON public.consent_records (service_order_id);

CREATE INDEX IF NOT EXISTS idx_consent_type_date
  ON public.consent_records (consent_type, created_at DESC);

-- ─────────────────────────────────────────────────────────────
-- RLS: consent_records
-- SELECT: técnico vê apenas os próprios; gestor/admin vê todos
-- INSERT: técnico/gestor/admin, com user_id = auth.uid()
-- UPDATE/DELETE: bloqueados (sem política = negado com RLS ativo)
-- ─────────────────────────────────────────────────────────────
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;

-- Técnico: SELECT somente dos próprios registros
DROP POLICY IF EXISTS consent_tecnico_select ON public.consent_records;
CREATE POLICY consent_tecnico_select ON public.consent_records
  FOR SELECT
  USING (
    get_user_role() = 'tecnico'
    AND user_id = auth.uid()
  );

-- Gestor e admin: SELECT de todos os registros
DROP POLICY IF EXISTS consent_gestor_select ON public.consent_records;
CREATE POLICY consent_gestor_select ON public.consent_records
  FOR SELECT
  USING (get_user_role() IN ('gestor', 'admin'));

-- Suporte: SELECT de todos (monitoramento operacional)
DROP POLICY IF EXISTS consent_suporte_select ON public.consent_records;
CREATE POLICY consent_suporte_select ON public.consent_records
  FOR SELECT
  USING (get_user_role() = 'suporte');

-- INSERT: técnico, gestor, admin — user_id deve ser o próprio auth.uid()
DROP POLICY IF EXISTS consent_insert ON public.consent_records;
CREATE POLICY consent_insert ON public.consent_records
  FOR INSERT
  WITH CHECK (
    get_user_role() IN ('tecnico', 'gestor', 'admin')
    AND user_id = auth.uid()
  );

-- NOTA: Não há política para UPDATE ou DELETE.
-- Registros de consentimento são imutáveis por design LGPD.

-- ─────────────────────────────────────────────────────────────
-- TRIGGER: auditoria de consent_records
-- Criado aqui (após a tabela existir) usando a função já criada
-- em security_audit_log.sql
-- ─────────────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_audit_consent_records ON public.consent_records;
CREATE TRIGGER trg_audit_consent_records
  AFTER INSERT OR UPDATE OR DELETE ON public.consent_records
  FOR EACH ROW EXECUTE FUNCTION public.fn_audit_log_trigger();

-- ─────────────────────────────────────────────────────────────
-- VERIFICAÇÃO
-- Execute após aplicar este arquivo:
-- SELECT tablename FROM pg_tables WHERE tablename = 'consent_records';
--   → Deve retornar 1 linha
-- SELECT policyname FROM pg_policies WHERE tablename = 'consent_records';
--   → Deve retornar: consent_tecnico_select, consent_gestor_select,
--                    consent_suporte_select, consent_insert
-- SELECT trigger_name FROM information_schema.triggers WHERE trigger_name LIKE 'trg_audit_%';
--   → Deve retornar 5 triggers (4 do security_audit_log.sql + trg_audit_consent_records)
-- ─────────────────────────────────────────────────────────────
