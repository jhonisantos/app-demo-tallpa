import * as z from "zod";

// ─── Status de Agendamento ────────────────────────────────────────────────────

export const SCHEDULING_STATUSES = [
  "unconfirmed",
  "confirmed",
  "refused_by_tech",
] as const;
export type SchedulingStatus = (typeof SCHEDULING_STATUSES)[number];

// ─── Interface: OS com dados de agendamento (saída do JOIN com companies) ─────

export interface ServiceOrderAgenda {
  id: string;
  phase_id: string;
  project_id: string;
  company_id: string | null;
  assigned_to: string | null;
  title: string;
  description: string | null;
  status: "pending" | "in_progress" | "completed" | "cancelled";
  scheduled_at: string | null;
  scheduled_end: string | null;
  scheduling_status: SchedulingStatus | null;
  completed_at: string | null;
  os_number: number;
  created_at: string;
  updated_at: string;
  // JOIN com companies
  companies: {
    trading_name: string;
    city: string | null;
  } | null;
}

// ─── Interface: Técnico ───────────────────────────────────────────────────────

export interface Technician {
  id: string;
  full_name: string;
  avatar_url: string | null;
}

// ─── Interface: Motivo de Bloqueio ────────────────────────────────────────────

export interface BlockReason {
  id: string;
  name: string;
  color: string; // hex, ex: "#EF4444"
}

// ─── Interface: Bloco de Agenda ───────────────────────────────────────────────

export interface AgendaBlock {
  id: string;
  technician_id: string;
  reason_id: string;
  block_date: string; // date string "YYYY-MM-DD"
  start_time: string; // time string "HH:MM"
  end_time: string;   // time string "HH:MM"
  notes: string | null;
  created_at: string;
  // JOIN com block_reasons
  block_reasons: BlockReason | null;
}

// ─── Schemas Zod para Server Actions (Regra 6) ───────────────────────────────

export const scheduleOrderSchema = z.object({
  os_id:         z.string().min(1),
  technician_id: z.string().min(1),
  scheduled_at:  z.string().min(1), // ISO 8601
  scheduled_end: z.string().min(1), // ISO 8601
});
export type ScheduleOrderData = z.infer<typeof scheduleOrderSchema>;

export const createAgendaBlockSchema = z.object({
  technician_id: z.string().min(1),
  reason_id:     z.string().min(1),
  block_date:    z.string().min(1), // YYYY-MM-DD
  start_time:    z.string().min(1), // HH:MM
  end_time:      z.string().min(1), // HH:MM
  notes:         z.string().optional(),
});
export type CreateAgendaBlockData = z.infer<typeof createAgendaBlockSchema>;

// ─── Interface: Capacidade Gerada (linha da escala) ───────────────────────────

export interface TechCapacity {
  id: string;
  technician_id: string;
  work_date: string;         // "yyyy-MM-dd"
  technician_name: string;   // profiles.full_name via JOIN
}

// ─── Schema: Geração de Capacidade ───────────────────────────────────────────

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const generateCapacitySchema = z.object({
  technicianIds: z
    .array(z.string().uuid())
    .min(1, "Selecione ao menos um técnico."),
  dateFrom: z.string().regex(dateRegex, "Data inválida."),
  dateTo:   z.string().regex(dateRegex, "Data inválida."),
});
export type GenerateCapacityData = z.infer<typeof generateCapacitySchema>;
