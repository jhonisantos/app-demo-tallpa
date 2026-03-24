-- ============================================================================
-- NOXCOM ERP — Fase 6: Estoque e Almoxarifado
-- Migration: create_inventory_tables.sql
-- ============================================================================
-- Tabelas criadas:
--   1. products              — Catálogo de produtos e materiais
--   2. stock_locations       — Almoxarifado Central + Estoque de cada técnico
--   3. inventory_stock       — Saldo atual por (produto, localização)
--   4. stock_movements       — Log completo de movimentações
--   5. serial_items          — Equipamentos de alto valor (nº série / MAC)
--   6. cable_reels           — Bobinas de cabo com controle de metragem
--   7. os_material_consumption — Baixa de material no encerramento da OS
--
-- Observação: type em stock_locations usa text ('warehouse' | 'tecnico').
-- O estoque móvel é o "Estoque de cada técnico" — nunca referenciar como "van".
-- ============================================================================

-- ============================================================================
-- TABELA 1: products (Catálogo de Produtos e Materiais)
-- ============================================================================
CREATE TABLE IF NOT EXISTS products (
  id                  uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  name                text          NOT NULL,
  sku                 text          UNIQUE,
  -- 'equipment' = Equipamento de Alto Valor | 'supply' = Insumo | 'cable' = Cabo/Bobina
  type                text          NOT NULL DEFAULT 'supply'
                        CHECK (type IN ('equipment', 'supply', 'cable')),
  -- 'm' = metro | 'un' = unidade | 'cx' = caixa
  unit                text          NOT NULL DEFAULT 'un'
                        CHECK (unit IN ('m', 'un', 'cx')),
  unit_cost           numeric(12,2),
  min_stock           numeric(12,2) NOT NULL DEFAULT 0,
  average_cost        numeric(12,2) NOT NULL DEFAULT 0,
  description         text,
  deleted_at          timestamptz,                   -- soft delete
  created_at          timestamptz   NOT NULL DEFAULT now(),
  updated_at          timestamptz   NOT NULL DEFAULT now()
);

COMMENT ON TABLE products
  IS 'Catálogo de produtos, materiais e insumos do almoxarifado';
COMMENT ON COLUMN products.type
  IS 'equipment = rastreado por nº série/MAC; supply = insumo por quantidade; cable = bobina por metragem';
COMMENT ON COLUMN products.average_cost
  IS 'Custo médio ponderado — recalculado a cada nova entrada de nota fiscal';

-- ============================================================================
-- TABELA 2: stock_locations (Locais de Estoque)
-- ============================================================================
CREATE TABLE IF NOT EXISTS stock_locations (
  id              uuid  PRIMARY KEY DEFAULT gen_random_uuid(),
  name            text  NOT NULL,
  -- 'warehouse' = Almoxarifado Central | 'tecnico' = Estoque de cada técnico
  type            text  NOT NULL
                    CHECK (type IN ('warehouse', 'tecnico')),
  -- null para o Almoxarifado Central; preenchido para o Estoque de cada técnico
  technician_id   uuid  REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  -- Cada técnico possui no máximo um estoque individual
  CONSTRAINT uq_technician_stock UNIQUE (technician_id)
);

COMMENT ON TABLE stock_locations
  IS 'Almoxarifado Central (type=warehouse) e Estoque de cada técnico (type=tecnico)';
COMMENT ON COLUMN stock_locations.technician_id
  IS 'null para o Almoxarifado Central; ID do técnico para seu estoque individual';

-- ============================================================================
-- TABELA 3: inventory_stock (Saldo Atual por Produto e Localização)
-- ============================================================================
CREATE TABLE IF NOT EXISTS inventory_stock (
  id              uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id      uuid          NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  location_id     uuid          NOT NULL REFERENCES stock_locations(id) ON DELETE CASCADE,
  quantity        numeric(12,2) NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  created_at      timestamptz   NOT NULL DEFAULT now(),
  updated_at      timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT uq_product_location UNIQUE (product_id, location_id)
);

COMMENT ON TABLE inventory_stock
  IS 'Saldo atual de cada produto por localização — atualizado a cada movimentação';

-- ============================================================================
-- TABELA 4: stock_movements (Log de Movimentações de Estoque)
-- ============================================================================
CREATE TABLE IF NOT EXISTS stock_movements (
  id                  uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id          uuid          NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  -- null em entradas de nota fiscal (origem externa)
  from_location       uuid          REFERENCES stock_locations(id) ON DELETE SET NULL,
  -- null em baixas de consumo (destino é o campo / OS)
  to_location         uuid          REFERENCES stock_locations(id) ON DELETE SET NULL,
  quantity            numeric(12,2) NOT NULL CHECK (quantity > 0),
  -- 'entry' = entrada de NF | 'transfer' = transferência entre locais | 'consumption' = baixa na OS
  movement_type       text          NOT NULL
                        CHECK (movement_type IN ('entry', 'transfer', 'consumption')),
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

-- ============================================================================
-- TABELA 5: serial_items (Equipamentos de Alto Valor com Nº de Série / MAC)
-- ============================================================================
CREATE TABLE IF NOT EXISTS serial_items (
  id              uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id      uuid    NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  serial_number   text    NOT NULL UNIQUE,
  mac_address     text,
  location_id     uuid    REFERENCES stock_locations(id) ON DELETE SET NULL,
  -- 'available' | 'in_use' | 'maintenance' | 'retired'
  status          text    NOT NULL DEFAULT 'available'
                    CHECK (status IN ('available', 'in_use', 'maintenance', 'retired')),
  notes           text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE serial_items
  IS 'Rastreamento individual de equipamentos de alto valor por número de série e MAC address';

-- ============================================================================
-- TABELA 6: cable_reels (Bobinas de Cabo com Controle de Metragem)
-- ============================================================================
CREATE TABLE IF NOT EXISTS cable_reels (
  id                  uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id          uuid          NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  -- etiqueta de identificação física da bobina (ex: APW3040)
  label               text          NOT NULL UNIQUE,
  initial_length_m    numeric(10,2) NOT NULL CHECK (initial_length_m > 0),
  current_length_m    numeric(10,2) NOT NULL CHECK (current_length_m >= 0),
  location_id         uuid          REFERENCES stock_locations(id) ON DELETE SET NULL,
  is_active           boolean       NOT NULL DEFAULT true,
  created_at          timestamptz   NOT NULL DEFAULT now(),
  updated_at          timestamptz   NOT NULL DEFAULT now()
);

COMMENT ON TABLE cable_reels
  IS 'Bobinas de cabo identificadas por etiqueta física com controle de metragem restante';
COMMENT ON COLUMN cable_reels.label
  IS 'Etiqueta de identificação física da bobina (ex: APW3040)';
COMMENT ON COLUMN cable_reels.current_length_m
  IS 'Metragem restante — decrementada a cada consumo registrado na OS';

-- ============================================================================
-- TABELA 7: os_material_consumption (Baixa de Material no Encerramento da OS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS os_material_consumption (
  id                  uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  service_order_id    uuid          NOT NULL REFERENCES service_orders(id) ON DELETE CASCADE,
  product_id          uuid          NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity            numeric(12,2) NOT NULL CHECK (quantity > 0),
  unit_cost           numeric(12,2),
  -- preenchido apenas para consumo de cabo — identifica qual bobina foi utilizada
  cable_reel_id       uuid          REFERENCES cable_reels(id) ON DELETE SET NULL,
  -- metragem antes do consumo (para auditoria de bobinas)
  initial_length_m    numeric(10,2),
  -- metragem após o consumo (para auditoria de bobinas)
  final_length_m      numeric(10,2),
  notes               text,
  consumed_by         uuid          NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at          timestamptz   NOT NULL DEFAULT now()
);

COMMENT ON TABLE os_material_consumption
  IS 'Registro de materiais consumidos pelo técnico ao encerrar uma OS (Passo C do check-out)';
COMMENT ON COLUMN os_material_consumption.cable_reel_id
  IS 'Preenchido apenas para products.type = cable; identifica a bobina utilizada';

-- ============================================================================
-- ÍNDICES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_products_type
  ON products (type) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_products_sku
  ON products (sku) WHERE deleted_at IS NULL AND sku IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_stock_locations_type
  ON stock_locations (type);

CREATE INDEX IF NOT EXISTS idx_stock_locations_technician
  ON stock_locations (technician_id) WHERE technician_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_inventory_stock_product
  ON inventory_stock (product_id);

CREATE INDEX IF NOT EXISTS idx_inventory_stock_location
  ON inventory_stock (location_id);

CREATE INDEX IF NOT EXISTS idx_stock_movements_product
  ON stock_movements (product_id);

CREATE INDEX IF NOT EXISTS idx_stock_movements_from
  ON stock_movements (from_location) WHERE from_location IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_stock_movements_to
  ON stock_movements (to_location) WHERE to_location IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_stock_movements_os
  ON stock_movements (service_order_id) WHERE service_order_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_stock_movements_project
  ON stock_movements (project_id) WHERE project_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_serial_items_product
  ON serial_items (product_id);

CREATE INDEX IF NOT EXISTS idx_serial_items_location
  ON serial_items (location_id) WHERE location_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_cable_reels_product
  ON cable_reels (product_id);

CREATE INDEX IF NOT EXISTS idx_cable_reels_location
  ON cable_reels (location_id) WHERE location_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_os_consumption_os
  ON os_material_consumption (service_order_id);

CREATE INDEX IF NOT EXISTS idx_os_consumption_product
  ON os_material_consumption (product_id);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
ALTER TABLE products                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_locations          ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_stock          ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements          ENABLE ROW LEVEL SECURITY;
ALTER TABLE serial_items             ENABLE ROW LEVEL SECURITY;
ALTER TABLE cable_reels              ENABLE ROW LEVEL SECURITY;
ALTER TABLE os_material_consumption  ENABLE ROW LEVEL SECURITY;

-- -------------------------------------------------------
-- Remove políticas antigas (database_schema.sql) e novas (idempotência)
-- Necessário porque CREATE POLICY falha se a política já existir.
-- -------------------------------------------------------

-- products (nomes antigos do database_schema.sql + novos)
DROP POLICY IF EXISTS products_staff                  ON products;
DROP POLICY IF EXISTS products_read                   ON products;
DROP POLICY IF EXISTS products_manager                ON products;

-- stock_locations (tabela nova — só os novos nomes)
DROP POLICY IF EXISTS stock_locations_manager         ON stock_locations;
DROP POLICY IF EXISTS stock_locations_tecnico         ON stock_locations;

-- inventory_stock (nomes antigos do database_schema.sql + novos)
DROP POLICY IF EXISTS stock_staff                     ON inventory_stock;
DROP POLICY IF EXISTS stock_tecnico                   ON inventory_stock;
DROP POLICY IF EXISTS inventory_stock_manager         ON inventory_stock;
DROP POLICY IF EXISTS inventory_stock_tecnico         ON inventory_stock;

-- stock_movements (tabela nova — só os novos nomes)
DROP POLICY IF EXISTS stock_movements_manager         ON stock_movements;
DROP POLICY IF EXISTS stock_movements_tecnico_insert  ON stock_movements;
DROP POLICY IF EXISTS stock_movements_tecnico_select  ON stock_movements;
DROP POLICY IF EXISTS stock_movements_financeiro      ON stock_movements;

-- serial_items (nomes antigos do database_schema.sql + novos)
DROP POLICY IF EXISTS serial_staff                    ON serial_items;
DROP POLICY IF EXISTS serial_read                     ON serial_items;
DROP POLICY IF EXISTS serial_items_manager            ON serial_items;
DROP POLICY IF EXISTS serial_items_read               ON serial_items;

-- cable_reels (nomes antigos do database_schema.sql + novos)
DROP POLICY IF EXISTS reels_staff                     ON cable_reels;
DROP POLICY IF EXISTS reels_read                      ON cable_reels;
DROP POLICY IF EXISTS cable_reels_manager             ON cable_reels;
DROP POLICY IF EXISTS cable_reels_read                ON cable_reels;

-- os_material_consumption (nomes antigos do database_schema.sql + novos)
DROP POLICY IF EXISTS consumption_staff               ON os_material_consumption;
DROP POLICY IF EXISTS consumption_tecnico_insert      ON os_material_consumption;
DROP POLICY IF EXISTS consumption_tecnico_select      ON os_material_consumption;
DROP POLICY IF EXISTS os_consumption_manager          ON os_material_consumption;
DROP POLICY IF EXISTS os_consumption_tecnico_insert   ON os_material_consumption;
DROP POLICY IF EXISTS os_consumption_tecnico_select   ON os_material_consumption;

-- -------------------------------------------------------
-- products
-- -------------------------------------------------------
-- gestor e almoxarifado gerenciam o catálogo completo
CREATE POLICY products_manager ON products
  FOR ALL
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('gestor', 'almoxarifado', 'admin')
  );

-- engenharia e técnico consultam produtos (para montar OS e registrar consumo)
CREATE POLICY products_read ON products
  FOR SELECT
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('engenharia', 'tecnico', 'financeiro')
    AND deleted_at IS NULL
  );

-- -------------------------------------------------------
-- stock_locations
-- -------------------------------------------------------
CREATE POLICY stock_locations_manager ON stock_locations
  FOR ALL
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('gestor', 'almoxarifado', 'admin')
  );

-- técnico visualiza apenas o próprio estoque e o almoxarifado central
CREATE POLICY stock_locations_tecnico ON stock_locations
  FOR SELECT
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'tecnico'
    AND (technician_id = auth.uid() OR type = 'warehouse')
  );

-- -------------------------------------------------------
-- inventory_stock
-- -------------------------------------------------------
CREATE POLICY inventory_stock_manager ON inventory_stock
  FOR ALL
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('gestor', 'almoxarifado', 'admin')
  );

CREATE POLICY inventory_stock_tecnico ON inventory_stock
  FOR SELECT
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'tecnico'
  );

-- -------------------------------------------------------
-- stock_movements
-- -------------------------------------------------------
CREATE POLICY stock_movements_manager ON stock_movements
  FOR ALL
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('gestor', 'almoxarifado', 'admin')
  );

-- técnico insere apenas movimentações de consumo com o próprio ID
CREATE POLICY stock_movements_tecnico_insert ON stock_movements
  FOR INSERT
  WITH CHECK (
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'tecnico'
    AND movement_type = 'consumption'
    AND created_by = auth.uid()
  );

CREATE POLICY stock_movements_tecnico_select ON stock_movements
  FOR SELECT
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'tecnico'
    AND created_by = auth.uid()
  );

-- financeiro consulta movimentações para cálculo de DRE (Fase 7)
CREATE POLICY stock_movements_financeiro ON stock_movements
  FOR SELECT
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('financeiro')
  );

-- -------------------------------------------------------
-- serial_items
-- -------------------------------------------------------
CREATE POLICY serial_items_manager ON serial_items
  FOR ALL
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('gestor', 'almoxarifado', 'admin')
  );

CREATE POLICY serial_items_read ON serial_items
  FOR SELECT
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('tecnico', 'engenharia', 'financeiro')
  );

-- -------------------------------------------------------
-- cable_reels
-- -------------------------------------------------------
CREATE POLICY cable_reels_manager ON cable_reels
  FOR ALL
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('gestor', 'almoxarifado', 'admin')
  );

CREATE POLICY cable_reels_read ON cable_reels
  FOR SELECT
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('tecnico', 'engenharia', 'financeiro')
  );

-- -------------------------------------------------------
-- os_material_consumption
-- -------------------------------------------------------
-- gestor, almoxarifado e financeiro têm acesso total (auditoria + DRE)
CREATE POLICY os_consumption_manager ON os_material_consumption
  FOR ALL
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('gestor', 'almoxarifado', 'financeiro', 'admin')
  );

-- técnico insere apenas com o próprio ID
CREATE POLICY os_consumption_tecnico_insert ON os_material_consumption
  FOR INSERT
  WITH CHECK (
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'tecnico'
    AND consumed_by = auth.uid()
  );

CREATE POLICY os_consumption_tecnico_select ON os_material_consumption
  FOR SELECT
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'tecnico'
    AND consumed_by = auth.uid()
  );

-- ============================================================================
-- FIM DA MIGRATION
-- ============================================================================
