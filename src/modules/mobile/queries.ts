import { createClient } from "@/lib/supabase/server";
import { format } from "date-fns";
import type { ServiceOrderMobile } from "./schemas";

/**
 * Retorna as OSs relevantes do técnico logado, ordenadas por horário.
 *
 * Regra de exibição (Fase 5.4 — Passo 1):
 *   - OSs de HOJE: qualquer status
 *   - OSs de DIAS ANTERIORES: apenas 'pending' ou 'in_progress' (atrasadas)
 *   - OSs de dias anteriores com status 'completed': OCULTAS
 *
 * TIMEZONE: usa format() do date-fns para obter a data local como string —
 * PROIBIDO toISOString() e startOfDay+addDays (operam em UTC no servidor, causam UTC shift).
 */
export async function getTodayOrders(
  userId: string
): Promise<ServiceOrderMobile[]> {
  const supabase = await createClient();

  const today = format(new Date(), "yyyy-MM-dd");
  const todayStart = `${today}T00:00:00`;
  const todayEnd = `${today}T23:59:59`;

  const { data, error } = await supabase
    .from("service_orders")
    .select(
      `
      id,
      os_number,
      title,
      description,
      status,
      scheduling_status,
      assigned_to,
      scheduled_at,
      scheduled_end,
      completed_at,
      project_phases:phase_id(name),
      companies:company_id(trading_name)
    `
    )
    .eq("assigned_to", userId)
    .or(
      `and(scheduled_at.gte.${todayStart},scheduled_at.lte.${todayEnd}),and(scheduled_at.lt.${todayStart},status.in.(pending,in_progress))`
    )
    .order("scheduled_at", { ascending: true });

  if (error || !data) return [];
  return data as unknown as ServiceOrderMobile[];
}
