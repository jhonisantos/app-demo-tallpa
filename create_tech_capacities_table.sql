-- ─── Migration: Fase 5.4 Passo 4 — Tabela de Capacidade Dinâmica ────────────
-- Criado em: 2026-03-18
-- Descrição: Armazena as "linhas de escala" geradas pelo gestor.
--            Uma linha = técnico × dia de trabalho.
--            O AgendaBoard filtra por essas linhas para montar o grid.

CREATE TABLE IF NOT EXISTS tech_capacities (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  technician_id  uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  work_date      date        NOT NULL,
  created_by     uuid        REFERENCES auth.users(id),
  created_at     timestamptz DEFAULT now(),
  CONSTRAINT tech_capacities_unique_slot UNIQUE (technician_id, work_date)
);

-- Índice para queries por range de data (filtro avançado do AgendaBoard)
CREATE INDEX IF NOT EXISTS tech_capacities_work_date_idx
  ON tech_capacities (work_date);

-- Índice para queries por técnico
CREATE INDEX IF NOT EXISTS tech_capacities_technician_id_idx
  ON tech_capacities (technician_id);

-- RLS: habilitado — gestores inserem/lêem; técnicos não precisam acessar
ALTER TABLE tech_capacities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated pode gerenciar capacidades"
  ON tech_capacities
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);
