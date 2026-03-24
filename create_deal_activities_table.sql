-- 1. Criar a nova tabela de atividades
CREATE TABLE IF NOT EXISTS public.deal_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('call', 'visit', 'email', 'proposal', 'note')),
  description text NOT NULL,
  scheduled_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- 2. Habilitar segurança em nível de linha (RLS)
ALTER TABLE public.deal_activities ENABLE ROW LEVEL SECURITY;

-- 3. Criar políticas de acesso (CRUD Básico)
-- (Neste modelo inicial, permitimos leitura e escrita livre para usuários autenticados)
CREATE POLICY "Usuários autenticados podem ver todas as atividades das oportunidades" 
  ON public.deal_activities FOR SELECT 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem inserir atividades" 
  ON public.deal_activities FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem editar atividades" 
  ON public.deal_activities FOR UPDATE 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem deletar atividades" 
  ON public.deal_activities FOR DELETE 
  USING (auth.role() = 'authenticated');

-- 4. Otimizar a performance: Índices nas chaves estrangeiras
CREATE INDEX idx_activities_deal_id ON public.deal_activities(deal_id);
