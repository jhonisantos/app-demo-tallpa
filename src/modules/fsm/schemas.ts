import * as z from "zod";

// ─── Constantes de Status ─────────────────────────────────────────────────────

export const SERVICE_ORDER_STATUSES = [
  "pending",
  "in_progress",
  "completed",
  "cancelled",
] as const;
export type ServiceOrderStatus = (typeof SERVICE_ORDER_STATUSES)[number];

// ─── Schema de Criação ────────────────────────────────────────────────────────
// Regra 1: scheduled_at é string (input date retorna string — não usar z.coerce)

export const createServiceOrderSchema = z.object({
  title:        z.string().min(3, "Título deve ter ao menos 3 caracteres"),
  description:  z.string().optional(),
  scheduled_at: z.string().optional(),
});
export type CreateServiceOrderData = z.infer<typeof createServiceOrderSchema>;

// ─── Interface de Leitura (saída do DB) ──────────────────────────────────────

export interface ServiceOrder {
  id: string;
  phase_id: string;
  project_id: string;
  company_id: string | null;
  assigned_to: string | null;
  title: string;
  description: string | null;
  status: ServiceOrderStatus;
  scheduled_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
