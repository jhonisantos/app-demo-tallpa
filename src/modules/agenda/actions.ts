"use server";

import { revalidatePath } from "next/cache";
import { addDays, format } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import {
  scheduleOrderSchema,
  createAgendaBlockSchema,
  generateCapacitySchema,
} from "@/modules/agenda/schemas";

// ─── scheduleOrder ────────────────────────────────────────────────────────────
// Atribui uma OS a um técnico com data/hora de início e fim.
// Define scheduling_status = 'unconfirmed' (gestor criou; técnico ainda não confirmou).

export async function scheduleOrder(
  data: unknown
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  // Autorização
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." };

  // Validação (Regra 6)
  const parsed = scheduleOrderSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos." };
  }

  const { os_id, technician_id, scheduled_at, scheduled_end } = parsed.data;

  const { error: updateError } = await supabase
    .from("service_orders")
    .update({
      assigned_to:       technician_id,
      scheduled_at:      scheduled_at,
      scheduled_end:     scheduled_end,
      scheduling_status: "unconfirmed",
    })
    .eq("id", os_id);

  if (updateError) {
    console.error("Erro ao agendar OS:", updateError);
    return { error: "Erro ao agendar a Ordem de Serviço." };
  }

  revalidatePath("/agendamento");
  return { success: true };
}

// ─── createAgendaBlock ────────────────────────────────────────────────────────
// Cria um bloqueio de capacidade para um técnico em uma data/horário específico.

export async function createAgendaBlock(
  data: unknown
): Promise<{ success: true; id: string } | { error: string }> {
  const supabase = await createClient();

  // Autorização
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." };

  // Validação (Regra 6)
  const parsed = createAgendaBlockSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos." };
  }

  // cleanEmptyStrings aplicado manualmente em notes (Regra 7)
  const payload = {
    ...parsed.data,
    notes: parsed.data.notes === "" ? null : (parsed.data.notes ?? null),
  };

  const { data: inserted, error: insertError } = await supabase
    .from("agenda_blocks")
    .insert(payload)
    .select("id")
    .single();

  if (insertError) {
    console.error("Erro ao criar bloqueio:", insertError);
    return { error: "Erro ao criar bloqueio de agenda." };
  }

  revalidatePath("/agendamento");
  return { success: true, id: inserted.id };
}

// ─── deleteAgendaBlock ────────────────────────────────────────────────────────
// Remove um bloqueio de capacidade, liberando o horário do técnico.

export async function deleteAgendaBlock(
  blockId: string
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  // Autorização
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." };

  if (!blockId) return { error: "ID do bloqueio inválido." };

  const { error: deleteError } = await supabase
    .from("agenda_blocks")
    .delete()
    .eq("id", blockId);

  if (deleteError) {
    console.error("Erro ao remover bloqueio:", deleteError);
    return { error: "Erro ao remover o bloqueio." };
  }

  revalidatePath("/agendamento");
  return { success: true };
}

// ─── confirmScheduling ────────────────────────────────────────────────────────
// Gestor confirma o agendamento → scheduling_status passa para 'confirmed'.

export async function confirmScheduling(
  osId: string
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." };

  if (!osId) return { error: "ID da OS inválido." };

  const { error: updateError } = await supabase
    .from("service_orders")
    .update({ scheduling_status: "confirmed" })
    .eq("id", osId);

  if (updateError) {
    console.error("Erro ao confirmar agendamento:", updateError);
    return { error: "Erro ao confirmar o agendamento." };
  }

  revalidatePath("/agendamento");
  return { success: true };
}

// ─── unscheduleOrder ─────────────────────────────────────────────────────────
// Remove o agendamento de uma OS, devolvendo-a ao backlog (limpa técnico e datas).

export async function unscheduleOrder(
  osId: string
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." };

  if (!osId) return { error: "ID da OS inválido." };

  const { error: updateError } = await supabase
    .from("service_orders")
    .update({
      assigned_to:       null,
      scheduled_at:      null,
      scheduled_end:     null,
      scheduling_status: null,
    })
    .eq("id", osId);

  if (updateError) {
    console.error("Erro ao desagendar OS:", updateError);
    return { error: "Erro ao remover o agendamento." };
  }

  revalidatePath("/agendamento");
  return { success: true };
}

// ─── rescheduleOrder ──────────────────────────────────────────────────────────
// Muda a data de uma OS já agendada, mantendo o técnico e o horário.
// scheduling_status volta para 'unconfirmed' (técnico precisa reconfirmar).

export async function rescheduleOrder(
  osId: string,
  newScheduledAt: string,
  newScheduledEnd: string
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." };

  if (!osId) return { error: "ID da OS inválido." };

  const { error: updateError } = await supabase
    .from("service_orders")
    .update({
      scheduled_at:      newScheduledAt,
      scheduled_end:     newScheduledEnd,
      scheduling_status: "unconfirmed",
    })
    .eq("id", osId);

  if (updateError) {
    console.error("Erro ao reagendar OS:", updateError);
    return { error: "Erro ao reagendar a Ordem de Serviço." };
  }

  revalidatePath("/agendamento");
  return { success: true };
}

// ─── generateCapacities ───────────────────────────────────────────────────────
// Cria linhas de escala (técnico × dia) na tabela tech_capacities.
// Recebe um ou mais técnicos e um range de datas — gera um registro por combinação.
// ON CONFLICT (technician_id, work_date) DO NOTHING: idempotente, seguro repetir.

export async function generateCapacities(
  data: unknown
): Promise<{ success: true; count: number } | { error: string }> {
  const supabase = await createClient();

  // Autorização
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." };

  // Validação (Regra 6)
  const parsed = generateCapacitySchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos." };
  }

  const { technicianIds, dateFrom, dateTo } = parsed.data;

  // Gera array de datas entre dateFrom e dateTo (inclusivo)
  const dates: string[] = [];
  let cursor = new Date(`${dateFrom}T12:00:00`); // meio-dia para evitar DST edge-cases
  const end   = new Date(`${dateTo}T12:00:00`);
  while (cursor <= end) {
    dates.push(format(cursor, "yyyy-MM-dd"));
    cursor = addDays(cursor, 1);
  }

  if (dates.length === 0) return { error: "Nenhuma data no intervalo." };

  // Monta registros: technicianIds × cada data
  const records = technicianIds.flatMap((techId) =>
    dates.map((date) => ({
      technician_id: techId,
      work_date:     date,
      created_by:    authData.user!.id,
    }))
  );

  const { error: insertError } = await supabase
    .from("tech_capacities")
    .upsert(records, { onConflict: "technician_id,work_date", ignoreDuplicates: true });

  if (insertError) {
    console.error("Erro ao gerar capacidades:", insertError);
    return { error: "Erro ao gerar as linhas de capacidade." };
  }

  revalidatePath("/agendamento");
  return { success: true, count: records.length };
}

// ─── deleteAgendaServiceOrder ─────────────────────────────────────────────────
// Exclui uma OS diretamente da agenda (gestor corrige erro de despacho).

export async function deleteAgendaServiceOrder(
  osId: string
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." };

  if (!osId) return { error: "ID da OS inválido." };

  const { error: deleteError } = await supabase
    .from("service_orders")
    .delete()
    .eq("id", osId);

  if (deleteError) {
    console.error("Erro ao excluir OS:", deleteError);
    return { error: "Erro ao excluir a Ordem de Serviço." };
  }

  revalidatePath("/agendamento");
  return { success: true };
}
