import * as z from "zod";

// ─── Schemas de Formulário ────────────────────────────────────────────────────

export const projectPhaseFormSchema = z.object({
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  description: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  estimated_cost: z.number().min(0, "Custo deve ser positivo").optional(), // Regra 1: nunca z.coerce.number()
});
export type ProjectPhaseFormData = z.infer<typeof projectPhaseFormSchema>;

export const updateProjectPhaseSchema = z.object({
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  description: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  estimated_cost: z.number().min(0, "Custo deve ser positivo").optional(),
  status: z.enum(["pending", "in_progress", "completed", "blocked"] as const),
});
export type UpdateProjectPhaseData = z.infer<typeof updateProjectPhaseSchema>;

export const updateProjectDatesSchema = z.object({
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});
export type UpdateProjectDatesData = z.infer<typeof updateProjectDatesSchema>;

// ─── Constantes de Enums (espelham o banco de dados) ─────────────────────────

export const PROJECT_STATUSES = [
  "draft",
  "active",
  "on_hold",
  "completed",
  "canceled",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PHASE_STATUSES = [
  "pending",
  "in_progress",
  "completed",
  "blocked",
] as const;
export type PhaseStatus = (typeof PHASE_STATUSES)[number];

// ─── Tipagens de leitura (saída do DB) ───────────────────────────────────────

export interface Project {
  id: string;
  name: string;
  deal_id: string | null;
  company_id: string;
  manager_id: string | null;
  status: ProjectStatus;
  start_date: string | null;
  end_date: string | null;
  budget: number | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectPhase {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  status: PhaseStatus;
  order_index: number;
  start_date: string | null;
  end_date: string | null;
  estimated_cost: number | null; // Requer migration: ALTER TABLE project_phases ADD COLUMN estimated_cost numeric;
  created_at: string;
  updated_at: string;
}
