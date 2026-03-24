import { z } from "zod";

// ─── Company Form ────────────────────────────────────────────
export const companyFormSchema = z.object({
  trading_name: z
    .string()
    .min(2, "Nome Fantasia deve ter pelo menos 2 caracteres"),
  legal_name: z.string().optional().or(z.literal("")),
  cnpj: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || /^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/.test(val),
      "CNPJ deve estar no formato 00.000.000/0000-00"
    ),
  email: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      "E-mail inválido"
    ),
  phone: z.string().optional().or(z.literal("")),
  zip_code: z.string().optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  city: z.string().optional().or(z.literal("")),
  state: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine((val) => !val || val.length === 2, "UF deve ter 2 caracteres"),
  notes: z.string().optional().or(z.literal("")),
});

export type CompanyFormData = z.infer<typeof companyFormSchema>;

// ─── Deal Form ───────────────────────────────────────────────
export const PIPELINE_STAGES = [
  "prospeccao",
  "visita_tecnica",
  "proposta_enviada",
  "contrato_fechado",
  "perdido",
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export const STAGE_LABELS: Record<PipelineStage, string> = {
  prospeccao: "Prospecção",
  visita_tecnica: "Visita Técnica",
  proposta_enviada: "Proposta Enviada",
  contrato_fechado: "Contrato Fechado",
  perdido: "Perdido",
};

export const dealFormSchema = z.object({
  title: z.string().min(3, "Título deve ter pelo menos 3 caracteres"),
  company_id: z
    .string()
    .refine(
      (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val),
      "Selecione um cliente"
    ),
  value: z.number().min(0, "Valor não pode ser negativo").optional(),
  stage: z.enum(PIPELINE_STAGES, {
    error: "Selecione o estágio",
  }),
  expected_close_date: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
});

export type DealFormData = z.infer<typeof dealFormSchema>;

// ─── Update Deal Form (partial — todos os campos opcionais) ──
export const updateDealSchema = z.object({
  title: z.string().min(3, "Título deve ter pelo menos 3 caracteres").optional(),
  company_id: z
    .string()
    .refine(
      (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val),
      "Selecione um cliente"
    )
    .optional(),
  value: z.number().min(0, "Valor não pode ser negativo").optional(),
  stage: z.enum(PIPELINE_STAGES, { error: "Estágio inválido" }).optional(),
  expected_close_date: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
});

export type UpdateDealData = z.infer<typeof updateDealSchema>;

// ─── Deal Activity Form ──────────────────────────────────────
export const ACTIVITY_TYPES = ["call", "visit", "email", "proposal", "note"] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  call: "Ligação",
  visit: "Reunião/Visita",
  email: "E-mail",
  proposal: "Proposta",
  note: "Nota Interna",
};

export const activityFormSchema = z.object({
  deal_id: z.string().uuid("Oportunidade inválida"),
  type: z.enum(ACTIVITY_TYPES, { error: "Tipo de atividade inválido" }),
  description: z.string().min(3, "A descrição deve ter pelo menos 3 caracteres"),
  scheduled_at: z.string().optional().or(z.literal("")),
});

export type ActivityFormData = z.infer<typeof activityFormSchema>;
