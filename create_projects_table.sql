-- 1. Criar a tabela de Projetos/Obras
CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,                    
  deal_id uuid REFERENCES public.deals(id), 
  company_id uuid NOT NULL REFERENCES public.companies(id), 
  manager_id uuid REFERENCES auth.users(id), -- O Engenheiro ou Gestor dono da obra
  status text NOT NULL CHECK (status IN ('draft', 'active', 'on_hold', 'completed', 'canceled')),
  start_date date,                       
  end_date date,                         
  budget numeric,                        
  description text,                      
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Habilitar RLS para Projetos
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários autenticados podem ver todos os projetos" 
  ON public.projects FOR SELECT 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem inserir projetos" 
  ON public.projects FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem editar projetos" 
  ON public.projects FOR UPDATE 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem deletar projetos" 
  ON public.projects FOR DELETE 
  USING (auth.role() = 'authenticated');

-- Índices de performance para Projetos
CREATE INDEX idx_projects_company_id ON public.projects(company_id);
CREATE INDEX idx_projects_deal_id ON public.projects(deal_id);
CREATE INDEX idx_projects_manager_id ON public.projects(manager_id);


-- 2. Criar a tabela de Fases do Projeto
CREATE TABLE IF NOT EXISTS public.project_phases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL,                    
  description text,
  status text NOT NULL CHECK (status IN ('pending', 'in_progress', 'completed', 'blocked')),
  order_index integer NOT NULL DEFAULT 0,
  start_date date,
  end_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Habilitar RLS para Fases do Projeto
ALTER TABLE public.project_phases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários autenticados podem ver todas as fases" 
  ON public.project_phases FOR SELECT 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem inserir fases" 
  ON public.project_phases FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem editar fases" 
  ON public.project_phases FOR UPDATE 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem deletar fases" 
  ON public.project_phases FOR DELETE 
  USING (auth.role() = 'authenticated');

-- Índices de performance para Fases
CREATE INDEX idx_project_phases_project_id ON public.project_phases(project_id);
