-- ============================================================================
-- NOXCOM ERP/FSM — Script Único de Inicialização do Banco de Dados
-- Arquivo: 00_init_demo_db.sql
-- ============================================================================
-- Gerado em: 2026-03-25
-- Consolidação idempotente dos 5 scripts de migração.
-- Pode ser executado múltiplas vezes sem erros de "already exists".
-- Nenhuma referência a security_*.sql.
-- ============================================================================


-- ############################################################################
-- BLOCO 1: DROP DE TODAS AS TABELAS (ordem reversa de dependência — CASCADE)
-- ############################################################################

-- Arquivo 5: create_tech_capacities_table.sql
DROP TABLE IF EXISTS tech_capacities CASCADE;

-- Arquivo 4: create_inventory_tables.sql (tabelas exclusivas)
DROP TABLE IF EXISTS stock_movements CASCADE;
DROP TABLE IF EXISTS stock_locations CASCADE;

-- Arquivo 3: create_projects_table.sql
DROP TABLE IF EXISTS project_phases CASCADE;

-- Arquivo 2: create_deal_activities_table.sql
DROP TABLE IF EXISTS deal_activities CASCADE;

-- Arquivo 1: database_schema.sql (ordem reversa de dependência)
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS technician_hours CASCADE;
DROP TABLE IF EXISTS financial_transactions CASCADE;
DROP TABLE IF EXISTS os_checklist_responses CASCADE;
DROP TABLE IF EXISTS os_checklist_items CASCADE;
DROP TABLE IF EXISTS os_checklists CASCADE;
DROP TABLE IF EXISTS os_material_consumption CASCADE;
DROP TABLE IF EXISTS os_photos CASCADE;
DROP TABLE IF EXISTS service_orders CASCADE;
DROP TABLE IF EXISTS cable_reels CASCADE;
DROP TABLE IF EXISTS serial_items CASCADE;
DROP TABLE IF EXISTS inventory_movements CASCADE;
DROP TABLE IF EXISTS inventory_stock CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS inventory_locations CASCADE;
DROP TABLE IF EXISTS project_diary_entries CASCADE;
DROP TABLE IF EXISTS project_tasks CASCADE;
DROP TABLE IF EXISTS projects CASCADE;
DROP TABLE IF EXISTS contacts CASCADE;
DROP TABLE IF EXISTS deals CASCADE;
DROP TABLE IF EXISTS companies CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;


-- ############################################################################
-- BLOCO 2: DROP DE TODOS OS ENUMs
-- ############################################################################
DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS pipeline_stage CASCADE;
DROP TYPE IF EXISTS project_status CASCADE;
DROP TYPE IF EXISTS service_order_status CASCADE;
DROP TYPE IF EXISTS inventory_movement_type CASCADE;
DROP TYPE IF EXISTS product_type CASCADE;
DROP TYPE IF EXISTS financial_type CASCADE;
DROP TYPE IF EXISTS financial_status CASCADE;
DROP TYPE IF EXISTS task_status CASCADE;
DROP TYPE IF EXISTS location_type CASCADE;


-- ############################################################################
-- BLOCO 3: DROP DE FUNÇÕES AUXILIARES
-- ############################################################################
DROP FUNCTION IF EXISTS trigger_set_updated_at() CASCADE;
DROP FUNCTION IF EXISTS get_user_role() CASCADE;


-- ############################################################################
-- ############################################################################
-- BLOCO 4: CRIAÇÃO — na ordem correta de dependência
-- ############################################################################
-- ############################################################################


-- ============================================================================
-- =====================  ARQUIVO 1: database_schema.sql  =====================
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
  'cliente',
  'almoxarifado',
  'engenharia',
  'comercial'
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
-- TABELA: profiles (extensão de auth.users do Supabase)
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
-- TABELA: companies (Clientes / Empresas)
-- ============================================================================
CREATE TABLE companies (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(200) NOT NULL,
  trading_name  VARCHAR(200),
  legal_name    VARCHAR(200),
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
-- TABELA: deals (Oportunidades do CRM — Pipeline de Vendas)
-- Inferida a partir do código da aplicação (crm/schemas.ts, crm/actions.ts)
-- ============================================================================
CREATE TABLE deals (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id          UUID         NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title               VARCHAR(200) NOT NULL,
  value               DECIMAL(15,2),
  stage               pipeline_stage NOT NULL DEFAULT 'prospeccao',
  expected_close_date DATE,
  notes               TEXT,
  created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_deals_company  ON deals(company_id);
CREATE INDEX idx_deals_stage    ON deals(stage);

-- ============================================================================
-- TABELA: contacts (Contatos de um Cliente)
-- ============================================================================
CREATE TABLE contacts (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id    UUID         NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name          VARCHAR(200) NOT NULL,
  role_title    VARCHAR(100),
  email         VARCHAR(200),
  phone         VARCHAR(20),
  is_primary    BOOLEAN      NOT NULL DEFAULT FALSE,
  deleted_at    TIMESTAMPTZ  NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA: projects (Projetos / Obras)
-- ============================================================================
CREATE TABLE projects (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id      UUID           NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  deal_id         UUID           REFERENCES deals(id) ON DELETE SET NULL,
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
  deleted_at      TIMESTAMPTZ    NULL,
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA: project_tasks (Tarefas de uma Obra — para Curva S)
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
-- TABELA: project_diary_entries (Diário de Obras — Portal do Cliente)
-- ============================================================================
CREATE TABLE project_diary_entries (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id      UUID        NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  author_id       UUID        NOT NULL REFERENCES profiles(id) ON DELETE SET NULL,
  title           VARCHAR(200),
  content         TEXT         NOT NULL,
  photo_urls      TEXT[],
  attachment_urls TEXT[]       NULL,
  is_public       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA: inventory_locations (Locais de Estoque)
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
-- TABELA: products (Produtos / Materiais)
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
  deleted_at        TIMESTAMPTZ    NULL,
  created_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA: inventory_stock (Estoque por Local)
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
-- TABELA: inventory_movements (Movimentações de Estoque)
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
-- TABELA: serial_items (Itens com Número de Série / MAC)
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
-- TABELA: cable_reels (Bobinas de Cabo)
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
-- TABELA: service_orders (Ordens de Serviço)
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
  deleted_at        TIMESTAMPTZ           NULL,
  created_at        TIMESTAMPTZ           NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ           NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA: os_photos (Fotos da OS — UUID gerado pelo mobile)
-- ============================================================================
CREATE TABLE os_photos (
  id              UUID PRIMARY KEY,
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
-- TABELA: os_material_consumption (Consumo de Material na OS)
-- ============================================================================
CREATE TABLE os_material_consumption (
  id                UUID PRIMARY KEY,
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
-- TABELA: os_checklists (Templates de Checklist)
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
-- TABELA: os_checklist_items (Itens do Template de Checklist)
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
-- TABELA: os_checklist_responses (Respostas do Técnico ao Checklist)
-- ============================================================================
CREATE TABLE os_checklist_responses (
  id                UUID PRIMARY KEY,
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
-- TABELA: financial_transactions (Contas a Pagar / Receber)
-- ============================================================================
CREATE TABLE financial_transactions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id      UUID            REFERENCES projects(id) ON DELETE SET NULL,
  company_id      UUID            REFERENCES companies(id) ON DELETE SET NULL,
  type            financial_type  NOT NULL,
  status          financial_status NOT NULL DEFAULT 'pendente',
  description     VARCHAR(300)    NOT NULL,
  amount          DECIMAL(15,2)   NOT NULL CHECK (amount > 0),
  due_date        DATE            NOT NULL,
  paid_at         DATE,
  payment_method  VARCHAR(50),
  supplier_name   VARCHAR(200)    NULL,
  receipt_url     TEXT,
  notes           TEXT,
  created_by      UUID            NOT NULL REFERENCES profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABELA: technician_hours (Horas do Técnico por OS)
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
-- TABELA: notifications (Alertas do Sistema)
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
-- ÍNDICES (database_schema.sql)
-- ============================================================================
CREATE INDEX idx_companies_pipeline       ON companies(pipeline_stage);
CREATE INDEX idx_companies_assigned       ON companies(assigned_to);
CREATE INDEX idx_contacts_company         ON contacts(company_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_projects_company         ON projects(company_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_projects_status          ON projects(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_projects_manager         ON projects(manager_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_projects_deal            ON projects(deal_id);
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
-- ROW LEVEL SECURITY
-- ============================================================================
ALTER TABLE profiles                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE deals                     ENABLE ROW LEVEL SECURITY;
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
-- DEALS
-- -------------------------------------------------------
CREATE POLICY deals_staff_select ON deals
  FOR SELECT USING (get_user_role() IN ('admin','gestor','financeiro','tecnico'));

CREATE POLICY deals_staff_modify ON deals
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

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
-- INVENTORY_LOCATIONS
-- -------------------------------------------------------
CREATE POLICY inv_locations_staff ON inventory_locations
  FOR ALL USING (get_user_role() IN ('admin','gestor'));

CREATE POLICY inv_locations_tecnico ON inventory_locations
  FOR SELECT USING (
    get_user_role() = 'tecnico'
    AND (technician_id = auth.uid() OR type = 'almoxarifado')
  );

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
-- ===========  ARQUIVO 2: create_deal_activities_table.sql  ==================
-- ============================================================================

CREATE TABLE deal_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('call', 'visit', 'email', 'proposal', 'note')),
  description text NOT NULL,
  scheduled_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE deal_activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários autenticados podem ver todas as atividades das oportunidades" 
  ON deal_activities FOR SELECT 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem inserir atividades" 
  ON deal_activities FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem editar atividades" 
  ON deal_activities FOR UPDATE 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem deletar atividades" 
  ON deal_activities FOR DELETE 
  USING (auth.role() = 'authenticated');

CREATE INDEX idx_activities_deal_id ON deal_activities(deal_id);


-- ============================================================================
-- ============  ARQUIVO 3: create_projects_table.sql  ========================
-- ============================================================================
-- NOTA: A tabela `projects` já foi criada acima (com deal_id incluso).
-- Aqui criamos apenas `project_phases`, que é exclusiva deste arquivo.

CREATE TABLE project_phases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  status text NOT NULL CHECK (status IN ('pending', 'in_progress', 'completed', 'blocked')),
  order_index integer NOT NULL DEFAULT 0,
  start_date date,
  end_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE project_phases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários autenticados podem ver todas as fases" 
  ON project_phases FOR SELECT 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem inserir fases" 
  ON project_phases FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem editar fases" 
  ON project_phases FOR UPDATE 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem deletar fases" 
  ON project_phases FOR DELETE 
  USING (auth.role() = 'authenticated');

CREATE INDEX idx_project_phases_project_id ON project_phases(project_id);


-- ============================================================================
-- =========  ARQUIVO 4: create_inventory_tables.sql  =========================
-- ============================================================================
-- Tabelas exclusivas deste arquivo (as compartilhadas já existem acima):
--   • stock_locations  (diferente de inventory_locations)
--   • stock_movements  (diferente de inventory_movements)

CREATE TABLE stock_locations (
  id              uuid  PRIMARY KEY DEFAULT gen_random_uuid(),
  name            text  NOT NULL,
  type            text  NOT NULL CHECK (type IN ('warehouse', 'tecnico')),
  technician_id   uuid  REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_technician_stock UNIQUE (technician_id)
);

COMMENT ON TABLE stock_locations
  IS 'Almoxarifado Central (type=warehouse) e Estoque de cada técnico (type=tecnico)';
COMMENT ON COLUMN stock_locations.technician_id
  IS 'null para o Almoxarifado Central; ID do técnico para seu estoque individual';

CREATE TABLE stock_movements (
  id                  uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id          uuid          NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  from_location       uuid          REFERENCES stock_locations(id) ON DELETE SET NULL,
  to_location         uuid          REFERENCES stock_locations(id) ON DELETE SET NULL,
  quantity            numeric(12,2) NOT NULL CHECK (quantity > 0),
  movement_type       text          NOT NULL CHECK (movement_type IN ('entry', 'transfer', 'consumption')),
  unit_cost           numeric(12,2),
  service_order_id    uuid          REFERENCES service_orders(id) ON DELETE SET NULL,
  project_id          uuid          REFERENCES projects(id) ON DELETE SET NULL,
  created_by          uuid          REFERENCES auth.users(id) ON DELETE SET NULL,
  notes               text,
  created_at          timestamptz   NOT NULL DEFAULT now()
);

COMMENT ON TABLE stock_movements
  IS 'Log imutável de todas as movimentações de estoque com rastreabilidade completa';
COMMENT ON COLUMN stock_movements.from_location
  IS 'null quando a origem é externa (entrada de nota fiscal)';
COMMENT ON COLUMN stock_movements.to_location
  IS 'null quando o destino é consumo em campo (baixa na OS)';

-- Índices exclusivos
CREATE INDEX idx_products_sku              ON products (sku) WHERE deleted_at IS NULL AND sku IS NOT NULL;
CREATE INDEX idx_stock_locations_type      ON stock_locations (type);
CREATE INDEX idx_stock_locations_tech      ON stock_locations (technician_id) WHERE technician_id IS NOT NULL;
CREATE INDEX idx_stock_movements_product   ON stock_movements (product_id);
CREATE INDEX idx_stock_movements_from      ON stock_movements (from_location) WHERE from_location IS NOT NULL;
CREATE INDEX idx_stock_movements_to        ON stock_movements (to_location) WHERE to_location IS NOT NULL;
CREATE INDEX idx_stock_movements_os        ON stock_movements (service_order_id) WHERE service_order_id IS NOT NULL;
CREATE INDEX idx_stock_movements_project   ON stock_movements (project_id) WHERE project_id IS NOT NULL;
CREATE INDEX idx_serial_items_location     ON serial_items (location_id) WHERE location_id IS NOT NULL;
CREATE INDEX idx_cable_reels_location      ON cable_reels (location_id) WHERE location_id IS NOT NULL;
CREATE INDEX idx_os_consumption_product    ON os_material_consumption (product_id);

-- RLS para tabelas exclusivas
ALTER TABLE stock_locations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements  ENABLE ROW LEVEL SECURITY;

CREATE POLICY stock_locations_manager ON stock_locations
  FOR ALL USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('gestor', 'almoxarifado', 'admin')
  );

CREATE POLICY stock_locations_tecnico ON stock_locations
  FOR SELECT USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'tecnico'
    AND (technician_id = auth.uid() OR type = 'warehouse')
  );

CREATE POLICY stock_movements_manager ON stock_movements
  FOR ALL USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('gestor', 'almoxarifado', 'admin')
  );

CREATE POLICY stock_movements_tecnico_insert ON stock_movements
  FOR INSERT WITH CHECK (
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'tecnico'
    AND movement_type = 'consumption'
    AND created_by = auth.uid()
  );

CREATE POLICY stock_movements_tecnico_select ON stock_movements
  FOR SELECT USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'tecnico'
    AND created_by = auth.uid()
  );

CREATE POLICY stock_movements_financeiro ON stock_movements
  FOR SELECT USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('financeiro')
  );

-- Policies atualizadas para products, inventory_stock, serial_items,
-- cable_reels e os_material_consumption (do create_inventory_tables.sql)
-- Substituem as do database_schema.sql com roles expandidos (almoxarifado, engenharia)

DROP POLICY IF EXISTS inv_locations_staff   ON inventory_locations;
DROP POLICY IF EXISTS inv_locations_tecnico ON inventory_locations;

CREATE POLICY products_manager ON products
  FOR ALL USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('gestor', 'almoxarifado', 'admin')
  );

CREATE POLICY products_read ON products
  FOR SELECT USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('engenharia', 'tecnico', 'financeiro')
    AND deleted_at IS NULL
  );

CREATE POLICY inventory_stock_manager ON inventory_stock
  FOR ALL USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('gestor', 'almoxarifado', 'admin')
  );

CREATE POLICY inventory_stock_tecnico ON inventory_stock
  FOR SELECT USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'tecnico'
  );

CREATE POLICY serial_items_manager ON serial_items
  FOR ALL USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('gestor', 'almoxarifado', 'admin')
  );

CREATE POLICY serial_items_read ON serial_items
  FOR SELECT USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('tecnico', 'engenharia', 'financeiro')
  );

CREATE POLICY cable_reels_manager ON cable_reels
  FOR ALL USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('gestor', 'almoxarifado', 'admin')
  );

CREATE POLICY cable_reels_read ON cable_reels
  FOR SELECT USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('tecnico', 'engenharia', 'financeiro')
  );

CREATE POLICY os_consumption_manager ON os_material_consumption
  FOR ALL USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('gestor', 'almoxarifado', 'financeiro', 'admin')
  );

CREATE POLICY os_consumption_tecnico_insert ON os_material_consumption
  FOR INSERT WITH CHECK (
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'tecnico'
    AND consumed_by = auth.uid()
  );

CREATE POLICY os_consumption_tecnico_select ON os_material_consumption
  FOR SELECT USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'tecnico'
    AND consumed_by = auth.uid()
  );


-- ============================================================================
-- ========  ARQUIVO 5: create_tech_capacities_table.sql  =====================
-- ============================================================================

CREATE TABLE tech_capacities (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  technician_id  uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  work_date      date        NOT NULL,
  created_by     uuid        REFERENCES auth.users(id),
  created_at     timestamptz DEFAULT now(),
  CONSTRAINT tech_capacities_unique_slot UNIQUE (technician_id, work_date)
);

CREATE INDEX tech_capacities_work_date_idx     ON tech_capacities (work_date);
CREATE INDEX tech_capacities_technician_id_idx ON tech_capacities (technician_id);

ALTER TABLE tech_capacities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated pode gerenciar capacidades"
  ON tech_capacities
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);


-- ============================================================================
-- FIM DO SCRIPT DE INICIALIZAÇÃO
-- ============================================================================
