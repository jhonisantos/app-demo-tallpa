import * as z from "zod";

// ============================================================================
// CONSTANTES DE ENUM — alinhadas com as CHECK constraints do banco
// ============================================================================

/** Tipo de produto: equipamento rastreado por série, insumo por quantidade ou cabo por metragem */
export const PRODUCT_TYPES = ["equipment", "supply", "cable"] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];

/** Unidade de medida do produto */
export const PRODUCT_UNITS = ["m", "un", "cx"] as const;
export type ProductUnit = (typeof PRODUCT_UNITS)[number];

/** Tipo de localização de estoque */
export const LOCATION_TYPES = ["warehouse", "tecnico"] as const;
export type LocationType = (typeof LOCATION_TYPES)[number];

/** Tipo de movimentação de estoque */
export const MOVEMENT_TYPES = ["entry", "transfer", "consumption"] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

/** Status de um item com número de série */
export const SERIAL_ITEM_STATUSES = [
  "available",
  "in_use",
  "maintenance",
  "retired",
] as const;
export type SerialItemStatus = (typeof SERIAL_ITEM_STATUSES)[number];

// ============================================================================
// LABELS — mapas para exibição em UI (PT-BR)
// ============================================================================

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  equipment: "Equipamento (Nº Série)",
  supply: "Insumo",
  cable: "Cabo / Bobina",
};

export const PRODUCT_UNIT_LABELS: Record<ProductUnit, string> = {
  m: "Metro (m)",
  un: "Unidade (un)",
  cx: "Caixa (cx)",
};

export const LOCATION_TYPE_LABELS: Record<LocationType, string> = {
  warehouse: "Almoxarifado Central",
  tecnico: "Estoque de cada técnico",
};

export const MOVEMENT_TYPE_LABELS: Record<MovementType, string> = {
  entry: "Entrada (Nota Fiscal)",
  transfer: "Transferência",
  consumption: "Baixa (Consumo na OS)",
};

export const SERIAL_ITEM_STATUS_LABELS: Record<SerialItemStatus, string> = {
  available: "Disponível",
  in_use: "Em Uso",
  maintenance: "Em Manutenção",
  retired: "Baixado",
};

// ============================================================================
// INTERFACES DE LEITURA — espelham as colunas do banco (para queries)
// ============================================================================

/** products — catálogo de produtos e materiais */
export interface Product {
  id: string;
  name: string;
  sku: string | null;
  type: ProductType;
  unit: ProductUnit;
  unit_cost: number | null;
  min_stock: number;
  average_cost: number;
  description: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

/** stock_locations — Almoxarifado Central ou Estoque de cada técnico */
export interface StockLocation {
  id: string;
  name: string;
  type: LocationType;
  technician_id: string | null;
  created_at: string;
}

/** inventory_stock — saldo atual de um produto em uma localização */
export interface StockBalance {
  id: string;
  product_id: string;
  location_id: string;
  quantity: number;
  created_at: string;
  updated_at: string;
}

/** stock_movements — log imutável de movimentações */
export interface StockMovement {
  id: string;
  product_id: string;
  from_location: string | null;
  to_location: string | null;
  quantity: number;
  movement_type: MovementType;
  unit_cost: number | null;
  service_order_id: string | null;
  project_id: string | null;
  created_by: string | null;
  notes: string | null;
  created_at: string;
}

/** serial_items — equipamentos rastreados individualmente por nº série / MAC */
export interface SerialItem {
  id: string;
  product_id: string;
  serial_number: string;
  mac_address: string | null;
  location_id: string | null;
  status: SerialItemStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

/** cable_reels — bobinas de cabo com controle de metragem restante */
export interface CableReel {
  id: string;
  product_id: string;
  label: string;
  initial_length_m: number;
  current_length_m: number;
  location_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/** os_material_consumption — baixa de material no encerramento de uma OS */
export interface OsMaterialConsumption {
  id: string;
  service_order_id: string;
  product_id: string;
  quantity: number;
  unit_cost: number | null;
  cable_reel_id: string | null;
  initial_length_m: number | null;
  final_length_m: number | null;
  notes: string | null;
  consumed_by: string;
  created_at: string;
}

// ============================================================================
// ZOD SCHEMAS — validação de formulários
//
// REGRA 1 DO PRD (IMUTÁVEL): PROIBIDO z.coerce.number()
// Usar z.number() + parseFloat manual no onChange do input numérico.
// ============================================================================

/**
 * Schema de criação de produto no catálogo.
 * Campos numéricos (unit_cost, min_stock) usam z.number() — o parseFloat
 * deve ser aplicado no onChange do input antes de chamar field.onChange.
 */
export const createProductSchema = z.object({
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres."),
  sku: z.string().optional(),
  type: z.enum(PRODUCT_TYPES, { error: "Tipo de produto inválido." }),
  unit: z.enum(PRODUCT_UNITS, { error: "Unidade inválida." }),
  // z.number() — parseFloat no onChange; nunca z.coerce.number()
  unit_cost: z.number().min(0, "Custo não pode ser negativo.").optional(),
  min_stock: z.number().min(0, "Estoque mínimo não pode ser negativo.").optional(),
  description: z.string().optional(),
});
export type CreateProductData = z.infer<typeof createProductSchema>;

/**
 * Schema de movimentação manual de estoque (entrada de NF, transferência).
 * Baixas de consumo da OS são registradas via os_material_consumption.
 */
export const stockMovementSchema = z.object({
  product_id: z.string().uuid("Produto inválido."),
  from_location: z.string().uuid("Localização de origem inválida.").optional(),
  to_location: z.string().uuid("Localização de destino inválida.").optional(),
  // z.number() — parseFloat no onChange; nunca z.coerce.number()
  quantity: z.number().min(0.01, "Quantidade deve ser maior que zero."),
  movement_type: z.enum(MOVEMENT_TYPES, { error: "Tipo de movimentação inválido." }),
  unit_cost: z.number().min(0, "Custo não pode ser negativo.").optional(),
  service_order_id: z.string().uuid("OS inválida.").optional(),
  project_id: z.string().uuid("Obra inválida.").optional(),
  notes: z.string().optional(),
});
export type StockMovementData = z.infer<typeof stockMovementSchema>;

/**
 * Schema de criação de localização de estoque.
 * technician_id é obrigatório quando type = 'tecnico'.
 */
export const createStockLocationSchema = z.object({
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres."),
  type: z.enum(LOCATION_TYPES, { error: "Tipo de localização inválido." }),
  technician_id: z.string().uuid("Técnico inválido.").optional(),
});
export type CreateStockLocationData = z.infer<typeof createStockLocationSchema>;

/**
 * Schema de registro de consumo de material na OS (Passo C do check-out).
 * Usado no PWA do técnico ao encerrar uma OS.
 */
export const osMaterialConsumptionSchema = z.object({
  product_id: z.string().uuid("Produto inválido."),
  // z.number() — parseFloat no onChange; nunca z.coerce.number()
  quantity: z.number().min(0.01, "Quantidade deve ser maior que zero."),
  cable_reel_id: z.string().uuid("Bobina inválida.").optional(),
  // metragem consumida em metros (apenas para products.type = 'cable')
  consumed_length_m: z.number().min(0.01).optional(),
  notes: z.string().optional(),
});
export type OsMaterialConsumptionData = z.infer<typeof osMaterialConsumptionSchema>;
