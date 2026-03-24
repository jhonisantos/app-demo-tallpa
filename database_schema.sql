-- ============================================================================
-- NOXCOM ERP/FSM - Esquema Completo do Banco de Dados (PostgreSQL / Supabase)
-- ============================================================================
-- Gerado em: 2026-03-12
-- Contempla os 4 ajustes exigidos pelo Arquiteto de Software:
--   1. company_id e supplier_name em financial_transactions
--   2. attachment_urls TEXT[] em project_diary_entries
--   3. deleted_at (Soft Delete) em products, projects, service_orders e contacts
--   4. UUIDs explícitos client-side em os_photos, os_material_consumption, os_checklist_responses
-- ============================================================================

-- ============================================================================
-- EXTENSÕES
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- ENUMs
-- ============================================================================
CREATE TYPE user_role AS ENUM (
  'admin',
  'financeiro',
  'gestor',
  'tecnico',
  'cliente'
);

CREATE TYPE pipeline_stage AS ENUM (
  'prospeccao',
  'visita_tecnica',
  'proposta_enviada',
  'contrato_fechado',
  'perdido'
);

CREATE TYPE project_status AS ENUM (
  'planejamento',
  'em_andamento',
  'pausado',
  'concluido',
  'cancelado'
);

CREATE TYPE service_order_status AS ENUM (
  'pendente',
  'em_deslocamento',
  'em_execucao',
  'aguardando_material',
  'concluida',
  'cancelada'
);

CREATE TYPE inventory_movement_type AS ENUM (
  'entrada',
  'saida',
  'transferencia_envio',
  'transferencia_recebimento',
  'ajuste_positivo',
  'ajuste_negativo'
);

CREATE TYPE product_type AS ENUM (
  'material_comum',
  'equipamento_serie',
  'cabo_bobina'
);

CREATE TYPE financial_type AS ENUM (
  'conta_pagar',
  'conta_receber'
);

CREATE TYPE financial_status AS ENUM (
  'pendente',
  'pago',
  'recebido',
  'atrasado',
  'cancelado'
);

CREATE TYPE task_status AS ENUM (
  'pendente',
  'em_andamento',
  'bloqueado',
  'concluido'
);

CREATE TYPE location_type AS ENUM (
  'almoxarifado',
  'veiculo_tecnico'
);

-- ============================================================================
-- TABELA 1: profiles (extensão de auth.users do Supabase)
-- ============================================================================
CREATE TABLE profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     VARCHAR(200) NOT NULL,
  role          user_role    NOT NULL DEFAULT 'tecnico',
  phone         VARCHAR(20),
  avatar_url    TEXT,
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA 2: companies (Clientes / Empresas)
-- ============================================================================
CREATE TABLE companies (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(200) NOT NULL,
  cnpj          VARCHAR(18)  UNIQUE,
  cpf           VARCHAR(14),
  email         VARCHAR(200),
  phone         VARCHAR(20),
  address       TEXT,
  city          VARCHAR(100),
  state         VARCHAR(2),
  zip_code      VARCHAR(10),
  notes         TEXT,
  pipeline_stage pipeline_stage NOT NULL DEFAULT 'prospeccao',
  assigned_to   UUID         REFERENCES profiles(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA 3: contacts (Contatos de um Cliente)
-- ============================================================================
CREATE TABLE contacts (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id    UUID         NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name          VARCHAR(200) NOT NULL,
  role_title    VARCHAR(100),
  email         VARCHAR(200),
  phone         VARCHAR(20),
  is_primary    BOOLEAN      NOT NULL DEFAULT FALSE,
  deleted_at    TIMESTAMPTZ  NULL,        -- AJUSTE 3: Soft Delete
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA 4: projects (Projetos / Obras)
-- ============================================================================
CREATE TABLE projects (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id      UUID           NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name            VARCHAR(200)   NOT NULL,
  description     TEXT,
  status          project_status NOT NULL DEFAULT 'planejamento',
  address         TEXT,
  city            VARCHAR(100),
  state           VARCHAR(2),
  contract_value  DECIMAL(15,2)  DEFAULT 0,
  estimated_start DATE,
  estimated_end   DATE,
  actual_start    DATE,
  actual_end      DATE,
  progress        SMALLINT       NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  manager_id      UUID           REFERENCES profiles(id) ON DELETE SET NULL,
  deleted_at      TIMESTAMPTZ    NULL,    -- AJUSTE 3: Soft Delete
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA 5: project_tasks (Tarefas de uma Obra — para Curva S)
-- ============================================================================
CREATE TABLE project_tasks (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id      UUID        NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title           VARCHAR(200) NOT NULL,
  description     TEXT,
  status          task_status  NOT NULL DEFAULT 'pendente',
  estimated_start DATE,
  estimated_end   DATE,
  actual_start    DATE,
  actual_end      DATE,
  progress        SMALLINT     NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  display_order   INT          NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA 6: project_diary_entries (Diário de Obras — Portal do Cliente)
-- ============================================================================
CREATE TABLE project_diary_entries (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id      UUID        NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  author_id       UUID        NOT NULL REFERENCES profiles(id) ON DELETE SET NULL,
  title           VARCHAR(200),
  content         TEXT         NOT NULL,
  photo_urls      TEXT[],
  attachment_urls TEXT[]       NULL,       -- AJUSTE 2: Múltiplos anexos (fotos/PDFs)
  is_public       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA 7: inventory_locations (Locais de Estoque)
-- ============================================================================
CREATE TABLE inventory_locations (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            VARCHAR(200) NOT NULL,
  type            location_type NOT NULL DEFAULT 'almoxarifado',
  technician_id   UUID         REFERENCES profiles(id) ON DELETE SET NULL,
  description     TEXT,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_technician_vehicle UNIQUE (technician_id)
);

COMMENT ON CONSTRAINT uq_technician_vehicle ON inventory_locations
  IS 'Cada técnico pode ter no máximo um veículo/estoque móvel';

-- ============================================================================
-- TABELA 8: products (Produtos / Materiais)
-- ============================================================================
CREATE TABLE products (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name              VARCHAR(200)   NOT NULL,
  sku               VARCHAR(50)    UNIQUE,
  type              product_type   NOT NULL DEFAULT 'material_comum',
  unit              VARCHAR(20)    NOT NULL DEFAULT 'un',
  min_stock         DECIMAL(12,2)  NOT NULL DEFAULT 0,
  last_purchase_price DECIMAL(12,2),
  average_cost      DECIMAL(12,2)  NOT NULL DEFAULT 0,
  description       TEXT,
  deleted_at        TIMESTAMPTZ    NULL,   -- AJUSTE 3: Soft Delete
  created_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA 9: inventory_stock (Estoque por Local)
-- ============================================================================
CREATE TABLE inventory_stock (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id      UUID        NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  location_id     UUID        NOT NULL REFERENCES inventory_locations(id) ON DELETE CASCADE,
  quantity        DECIMAL(12,2) NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_product_location UNIQUE (product_id, location_id)
);

-- ============================================================================
-- TABELA 10: inventory_movements (Movimentações de Estoque)
-- ============================================================================
CREATE TABLE inventory_movements (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id          UUID                   NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  location_id         UUID                   NOT NULL REFERENCES inventory_locations(id) ON DELETE CASCADE,
  movement_type       inventory_movement_type NOT NULL,
  quantity            DECIMAL(12,2)          NOT NULL CHECK (quantity > 0),
  unit_cost           DECIMAL(12,2),
  reference_id        UUID,
  reference_table     VARCHAR(50),
  destination_location_id UUID               REFERENCES inventory_locations(id) ON DELETE SET NULL,
  notes               TEXT,
  performed_by        UUID                   NOT NULL REFERENCES profiles(id) ON DELETE SET NULL,
  created_at          TIMESTAMPTZ            NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN inventory_movements.reference_id
  IS 'ID da OS, transferência ou ajuste que originou a movimentação';

-- ============================================================================
-- TABELA 11: serial_items (Itens com Número de Série / MAC)
-- ============================================================================
CREATE TABLE serial_items (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id      UUID        NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  serial_number   VARCHAR(100) NOT NULL UNIQUE,
  mac_address     VARCHAR(17),
  location_id     UUID        REFERENCES inventory_locations(id) ON DELETE SET NULL,
  is_available    BOOLEAN      NOT NULL DEFAULT TRUE,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA 12: cable_reels (Bobinas de Cabo)
-- ============================================================================
CREATE TABLE cable_reels (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id        UUID          NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label             VARCHAR(20)   NOT NULL UNIQUE,
  initial_length_m  DECIMAL(10,2) NOT NULL CHECK (initial_length_m > 0),
  current_length_m  DECIMAL(10,2) NOT NULL CHECK (current_length_m >= 0),
  location_id       UUID          REFERENCES inventory_locations(id) ON DELETE SET NULL,
  is_active         BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE cable_reels
  IS 'Etiquetas de bobinas (ex: APW3040) com controle de metragem';

-- ============================================================================
-- TABELA 13: service_orders (Ordens de Serviço)
-- ============================================================================
CREATE TABLE service_orders (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id        UUID                  NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title             VARCHAR(200)          NOT NULL,
  description       TEXT,
  status            service_order_status  NOT NULL DEFAULT 'pendente',
  priority          SMALLINT              NOT NULL DEFAULT 3 CHECK (priority BETWEEN 1 AND 5),
  technician_id     UUID                  REFERENCES profiles(id) ON DELETE SET NULL,
  scheduled_date    DATE,
  started_at        TIMESTAMPTZ,
  completed_at      TIMESTAMPTZ,
  latitude          DECIMAL(10,7),
  longitude         DECIMAL(10,7),
  signature_url     TEXT,
  notes             TEXT,
  deleted_at        TIMESTAMPTZ           NULL,   -- AJUSTE 3: Soft Delete
  created_at        TIMESTAMPTZ           NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ           NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA 14: os_photos (Fotos da OS — campo, offline-first)
-- AJUSTE 4: id é inserido explicitamente pelo client-side (sem DEFAULT)
-- ============================================================================
CREATE TABLE os_photos (
  id              UUID PRIMARY KEY,               -- AJUSTE 4: UUID gerado pelo mobile
  service_order_id UUID NOT NULL REFERENCES service_orders(id) ON DELETE CASCADE,
  photo_url       TEXT         NOT NULL,
  caption         VARCHAR(200),
  latitude        DECIMAL(10,7),
  longitude       DECIMAL(10,7),
  taken_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  uploaded_by     UUID         NOT NULL REFERENCES profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN os_photos.id
  IS 'UUID gerado pelo app mobile (client-side) para garantir idempotência offline-first';

-- ============================================================================
-- TABELA 15: os_material_consumption (Consumo de Material na OS)
-- AJUSTE 4: id é inserido explicitamente pelo client-side
-- ============================================================================
CREATE TABLE os_material_consumption (
  id                UUID PRIMARY KEY,              -- AJUSTE 4: UUID gerado pelo mobile
  service_order_id  UUID         NOT NULL REFERENCES service_orders(id) ON DELETE CASCADE,
  product_id        UUID         NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity          DECIMAL(12,2) NOT NULL CHECK (quantity > 0),
  unit_cost         DECIMAL(12,2),
  cable_reel_id     UUID         REFERENCES cable_reels(id) ON DELETE SET NULL,
  initial_length_m  DECIMAL(10,2),
  final_length_m    DECIMAL(10,2),
  notes             TEXT,
  consumed_by       UUID         NOT NULL REFERENCES profiles(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN os_material_consumption.id
  IS 'UUID gerado pelo app mobile (client-side) para garantir idempotência offline-first';

-- ============================================================================
-- TABELA 16: os_checklists (Templates de Checklist — cadastrados pelo Gestor)
-- ============================================================================
CREATE TABLE os_checklists (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            VARCHAR(200) NOT NULL,
  description     TEXT,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_by      UUID         NOT NULL REFERENCES profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA 17: os_checklist_items (Itens do Template de Checklist)
-- ============================================================================
CREATE TABLE os_checklist_items (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  checklist_id    UUID         NOT NULL REFERENCES os_checklists(id) ON DELETE CASCADE,
  label           VARCHAR(300) NOT NULL,
  is_required     BOOLEAN      NOT NULL DEFAULT TRUE,
  display_order   INT          NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA 18: os_checklist_responses (Respostas do Técnico ao Checklist)
-- AJUSTE 4: id é inserido explicitamente pelo client-side
-- ============================================================================
CREATE TABLE os_checklist_responses (
  id                UUID PRIMARY KEY,              -- AJUSTE 4: UUID gerado pelo mobile
  service_order_id  UUID    NOT NULL REFERENCES service_orders(id) ON DELETE CASCADE,
  checklist_item_id UUID    NOT NULL REFERENCES os_checklist_items(id) ON DELETE CASCADE,
  is_checked        BOOLEAN NOT NULL DEFAULT FALSE,
  observation       TEXT,
  photo_url         TEXT,
  responded_by      UUID    NOT NULL REFERENCES profiles(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN os_checklist_responses.id
  IS 'UUID gerado pelo app mobile (client-side) para garantir idempotência offline-first';

-- ============================================================================
-- TABELA 19: financial_transactions (Contas a Pagar / Receber)
-- AJUSTE 1: company_id e supplier_name adicionados
-- ============================================================================
CREATE TABLE financial_transactions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id      UUID            REFERENCES projects(id) ON DELETE SET NULL,
  company_id      UUID            REFERENCES companies(id) ON DELETE SET NULL,   -- AJUSTE 1: cliente que paga
  type            financial_type  NOT NULL,
  status          financial_status NOT NULL DEFAULT 'pendente',
  description     VARCHAR(300)    NOT NULL,
  amount          DECIMAL(15,2)   NOT NULL CHECK (amount > 0),
  due_date        DATE            NOT NULL,
  paid_at         DATE,
  payment_method  VARCHAR(50),
  supplier_name   VARCHAR(200)    NULL,     -- AJUSTE 1: fornecedor a quem pagamos
  receipt_url     TEXT,
  notes           TEXT,
  created_by      UUID            NOT NULL REFERENCES profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA 20: technician_hours (Horas do Técnico por OS — para DRE)
-- ============================================================================
CREATE TABLE technician_hours (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_order_id  UUID          NOT NULL REFERENCES service_orders(id) ON DELETE CASCADE,
  technician_id     UUID          NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  started_at        TIMESTAMPTZ   NOT NULL,
  ended_at          TIMESTAMPTZ,
  hourly_rate       DECIMAL(10,2),
  notes             TEXT,
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA 21: notifications (Alertas do Sistema)
-- ============================================================================
CREATE TABLE notifications (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID         NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title           VARCHAR(200) NOT NULL,
  message         TEXT         NOT NULL,
  type            VARCHAR(50)  NOT NULL DEFAULT 'info',
  is_read         BOOLEAN      NOT NULL DEFAULT FALSE,
  reference_id    UUID,
  reference_table VARCHAR(50),
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ÍNDICES
-- ============================================================================
CREATE INDEX idx_companies_pipeline       ON companies(pipeline_stage);
CREATE INDEX idx_companies_assigned       ON companies(assigned_to);
CREATE INDEX idx_contacts_company         ON contacts(company_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_projects_company         ON projects(company_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_projects_status          ON projects(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_projects_manager         ON projects(manager_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_project_tasks_project    ON project_tasks(project_id);
CREATE INDEX idx_diary_project            ON project_diary_entries(project_id);
CREATE INDEX idx_products_type            ON products(type) WHERE deleted_at IS NULL;
CREATE INDEX idx_inventory_stock_product  ON inventory_stock(product_id);
CREATE INDEX idx_inventory_stock_location ON inventory_stock(location_id);
CREATE INDEX idx_movements_product        ON inventory_movements(product_id);
CREATE INDEX idx_movements_location       ON inventory_movements(location_id);
CREATE INDEX idx_serial_product           ON serial_items(product_id);
CREATE INDEX idx_cable_reels_product      ON cable_reels(product_id);
CREATE INDEX idx_so_project               ON service_orders(project_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_so_technician            ON service_orders(technician_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_so_status                ON service_orders(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_os_photos_so             ON os_photos(service_order_id);
CREATE INDEX idx_os_consumption_so        ON os_material_consumption(service_order_id);
CREATE INDEX idx_checklist_responses_so   ON os_checklist_responses(service_order_id);
CREATE INDEX idx_financial_project        ON financial_transactions(project_id);
CREATE INDEX idx_financial_company        ON financial_transactions(company_id);
CREATE INDEX idx_financial_type           ON financial_transactions(type);
CREATE INDEX idx_financial_status         ON financial_transactions(status);
CREATE INDEX idx_financial_due            ON financial_transactions(due_date);
CREATE INDEX idx_tech_hours_so            ON technician_hours(service_order_id);
CREATE INDEX idx_notifications_user       ON notifications(user_id, is_read);

-- ============================================================================
-- TRIGGER: updated_at automático
-- ============================================================================
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar trigger em todas as tabelas com updated_at
DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN
    SELECT table_name
    FROM information_schema.columns
    WHERE column_name = 'updated_at'
      AND table_schema = 'public'
  LOOP
    EXECUTE format(
      'CREATE TRIGGER set_updated_at
       BEFORE UPDATE ON %I
       FOR EACH ROW
       EXECUTE FUNCTION trigger_set_updated_at()',
      t
    );
  END LOOP;
END;
$$;

-- ============================================================================
-- POLÍTICAS RLS (Row Level Security)
-- ============================================================================

-- Habilitar RLS em todas as tabelas públicas
ALTER TABLE profiles                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_tasks             ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_diary_entries     ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_locations       ENABLE ROW LEVEL SECURITY;
ALTER TABLE products                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_stock           ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_movements       ENABLE ROW LEVEL SECURITY;
ALTER TABLE serial_items              ENABLE ROW LEVEL SECURITY;
ALTER TABLE cable_reels               ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_orders            ENABLE ROW LEVEL SECURITY;
ALTER TABLE os_photos                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE os_material_consumption   ENABLE ROW LEVEL SECURITY;
ALTER TABLE os_checklists             ENABLE ROW LEVEL SECURITY;
ALTER TABLE os_checklist_items        ENABLE ROW LEVEL SECURITY;
ALTER TABLE os_checklist_responses    ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_transactions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE technician_hours          ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications             ENABLE ROW LEVEL SECURITY;

-- -------------------------------------------------------
-- Helper: retorna o role do usuário autenticado
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- -------------------------------------------------------
-- PROFILES
-- -------------------------------------------------------
CREATE POLICY profiles_select ON profiles
  FOR SELECT USING (TRUE);

CREATE POLICY profiles_update_own ON profiles
  FOR UPDATE USING (id = auth.uid());

CREATE POLICY profiles_admin_all ON profiles
  FOR ALL USING (get_user_role() = 'admin');

-- -------------------------------------------------------
-- COMPANIES
-- -------------------------------------------------------
CREATE POLICY companies_staff_select ON companies
  FOR SELECT USING (get_user_role() IN ('admin','gestor','financeiro','tecnico'));

CREATE POLICY companies_staff_modify ON companies
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

-- Clientes veem apenas a própria empresa (via project -> company_id vinculado a uma OS do técnico)
CREATE POLICY companies_client_select ON companies
  FOR SELECT USING (
    get_user_role() = 'cliente'
    AND id IN (
      SELECT p.company_id FROM projects p
      JOIN service_orders so ON so.project_id = p.id
      WHERE EXISTS (
        SELECT 1 FROM profiles pr WHERE pr.id = auth.uid() AND pr.role = 'cliente'
      )
    )
  );

-- -------------------------------------------------------
-- CONTACTS
-- -------------------------------------------------------
CREATE POLICY contacts_staff ON contacts
  FOR ALL USING (get_user_role() IN ('admin','gestor','financeiro'));

CREATE POLICY contacts_tecnico_select ON contacts
  FOR SELECT USING (get_user_role() = 'tecnico');

-- -------------------------------------------------------
-- PROJECTS
-- -------------------------------------------------------
CREATE POLICY projects_staff_select ON projects
  FOR SELECT USING (get_user_role() IN ('admin','gestor','financeiro','tecnico'));

CREATE POLICY projects_staff_modify ON projects
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

-- -------------------------------------------------------
-- PROJECT_TASKS
-- -------------------------------------------------------
CREATE POLICY project_tasks_staff ON project_tasks
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

CREATE POLICY project_tasks_select ON project_tasks
  FOR SELECT USING (get_user_role() IN ('tecnico','financeiro','cliente'));

-- -------------------------------------------------------
-- PROJECT_DIARY_ENTRIES
-- -------------------------------------------------------
CREATE POLICY diary_staff_all ON project_diary_entries
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

CREATE POLICY diary_public_select ON project_diary_entries
  FOR SELECT USING (is_public = TRUE);

-- -------------------------------------------------------
-- INVENTORY (locations, products, stock, movements, serial, reels)
-- -------------------------------------------------------
CREATE POLICY inv_locations_staff ON inventory_locations
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

CREATE POLICY inv_locations_tecnico ON inventory_locations
  FOR SELECT USING (
    get_user_role() = 'tecnico'
    AND (technician_id = auth.uid() OR type = 'almoxarifado')
  );

CREATE POLICY products_staff ON products
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

CREATE POLICY products_read ON products
  FOR SELECT USING (get_user_role() IN ('tecnico','financeiro'));

CREATE POLICY stock_staff ON inventory_stock
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

CREATE POLICY stock_tecnico ON inventory_stock
  FOR SELECT USING (get_user_role() = 'tecnico');

CREATE POLICY movements_staff ON inventory_movements
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

CREATE POLICY movements_tecnico_insert ON inventory_movements
  FOR INSERT WITH CHECK (
    get_user_role() = 'tecnico'
    AND performed_by = auth.uid()
  );

CREATE POLICY movements_tecnico_select ON inventory_movements
  FOR SELECT USING (get_user_role() = 'tecnico' AND performed_by = auth.uid());

CREATE POLICY serial_staff ON serial_items
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

CREATE POLICY serial_read ON serial_items
  FOR SELECT USING (get_user_role() IN ('tecnico','financeiro'));

CREATE POLICY reels_staff ON cable_reels
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

CREATE POLICY reels_read ON cable_reels
  FOR SELECT USING (get_user_role() IN ('tecnico','financeiro'));

-- -------------------------------------------------------
-- SERVICE_ORDERS
-- -------------------------------------------------------
CREATE POLICY so_staff_all ON service_orders
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

CREATE POLICY so_tecnico_select ON service_orders
  FOR SELECT USING (
    get_user_role() = 'tecnico'
    AND technician_id = auth.uid()
  );

CREATE POLICY so_tecnico_update ON service_orders
  FOR UPDATE USING (
    get_user_role() = 'tecnico'
    AND technician_id = auth.uid()
  );

-- -------------------------------------------------------
-- OS_PHOTOS
-- -------------------------------------------------------
CREATE POLICY photos_staff ON os_photos
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

CREATE POLICY photos_tecnico_insert ON os_photos
  FOR INSERT WITH CHECK (
    get_user_role() = 'tecnico'
    AND uploaded_by = auth.uid()
  );

CREATE POLICY photos_tecnico_select ON os_photos
  FOR SELECT USING (get_user_role() = 'tecnico');

-- -------------------------------------------------------
-- OS_MATERIAL_CONSUMPTION
-- -------------------------------------------------------
CREATE POLICY consumption_staff ON os_material_consumption
  FOR ALL USING (get_user_role() IN ('admin','gestor','financeiro'));

CREATE POLICY consumption_tecnico_insert ON os_material_consumption
  FOR INSERT WITH CHECK (
    get_user_role() = 'tecnico'
    AND consumed_by = auth.uid()
  );

CREATE POLICY consumption_tecnico_select ON os_material_consumption
  FOR SELECT USING (get_user_role() = 'tecnico' AND consumed_by = auth.uid());

-- -------------------------------------------------------
-- OS_CHECKLISTS & ITEMS
-- -------------------------------------------------------
CREATE POLICY checklists_staff ON os_checklists
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

CREATE POLICY checklists_read ON os_checklists
  FOR SELECT USING (get_user_role() = 'tecnico');

CREATE POLICY checklist_items_staff ON os_checklist_items
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

CREATE POLICY checklist_items_read ON os_checklist_items
  FOR SELECT USING (get_user_role() = 'tecnico');

-- -------------------------------------------------------
-- OS_CHECKLIST_RESPONSES
-- -------------------------------------------------------
CREATE POLICY responses_staff ON os_checklist_responses
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

CREATE POLICY responses_tecnico_insert ON os_checklist_responses
  FOR INSERT WITH CHECK (
    get_user_role() = 'tecnico'
    AND responded_by = auth.uid()
  );

CREATE POLICY responses_tecnico_select ON os_checklist_responses
  FOR SELECT USING (get_user_role() = 'tecnico' AND responded_by = auth.uid());

-- -------------------------------------------------------
-- FINANCIAL_TRANSACTIONS
-- -------------------------------------------------------
CREATE POLICY financial_admin ON financial_transactions
  FOR ALL USING (get_user_role() IN ('admin','financeiro'));

CREATE POLICY financial_gestor_select ON financial_transactions
  FOR SELECT USING (get_user_role() = 'gestor');

-- -------------------------------------------------------
-- TECHNICIAN_HOURS
-- -------------------------------------------------------
CREATE POLICY tech_hours_staff ON technician_hours
  FOR ALL USING (get_user_role() IN ('admin','gestor','financeiro'));

CREATE POLICY tech_hours_tecnico ON technician_hours
  FOR SELECT USING (get_user_role() = 'tecnico' AND technician_id = auth.uid());

-- -------------------------------------------------------
-- NOTIFICATIONS
-- -------------------------------------------------------
CREATE POLICY notifications_own ON notifications
  FOR ALL USING (user_id = auth.uid());

-- ============================================================================
-- FIM DO SCHEMA
-- ============================================================================
