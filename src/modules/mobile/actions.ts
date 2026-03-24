"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import * as z from "zod";

// ─── recordConsent ─────────────────────────────────────────────────────────────
// Registra consentimento explícito do técnico para coleta de dados sensíveis.
// LGPD Art. 7 I — base legal: consentimento inequívoco do titular.

const recordConsentSchema = z.object({
  service_order_id: z.string().uuid("ID da OS inválido."),
  consent_type: z.enum(["gps_location", "photo_upload", "signature"]),
  consent_given: z.boolean(),
});

export async function recordConsent(
  data: unknown
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." };

  // Guard: apenas técnico registra consentimento via PWA
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  if (profile?.role !== "tecnico") {
    return { error: "Sem permissão para registrar consentimento." };
  }

  const parsed = recordConsentSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos." };
  }

  const { error: insertError } = await supabase
    .from("consent_records")
    .insert({
      user_id:          authData.user.id,
      consent_type:     parsed.data.consent_type,
      consent_given:    parsed.data.consent_given,
      service_order_id: parsed.data.service_order_id,
    });

  if (insertError) {
    console.error("Erro ao registrar consentimento:", insertError);
    return { error: "Erro ao registrar consentimento." };
  }

  return { success: true };
}

const osIdSchema = z.string().uuid("ID da OS inválido.");

// ─── acceptScheduling ─────────────────────────────────────────────────────────
// Técnico confirma que recebeu e aceita o agendamento.
// scheduling_status: 'unconfirmed' → 'confirmed'

export async function acceptScheduling(
  osId: string
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." };

  const parsed = osIdSchema.safeParse(osId);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Dados inválidos." };

  const userId = authData.user.id;

  const { error: updateError } = await supabase
    .from("service_orders")
    .update({ scheduling_status: "confirmed" })
    .eq("id", parsed.data)
    .eq("assigned_to", userId);

  if (updateError) {
    console.error("Erro ao aceitar agendamento:", updateError);
    return { error: "Erro ao aceitar o agendamento." };
  }

  revalidatePath("/agendamento");
  revalidatePath("/agenda");
  return { success: true };
}

// ─── refuseScheduling ─────────────────────────────────────────────────────────
// Técnico recusa o agendamento.
// scheduling_status: 'unconfirmed' → 'refused_by_tech'

export async function refuseScheduling(
  osId: string
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." };

  const parsed = osIdSchema.safeParse(osId);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Dados inválidos." };

  const userId = authData.user.id;

  const { error: updateError } = await supabase
    .from("service_orders")
    .update({ scheduling_status: "refused_by_tech" })
    .eq("id", parsed.data)
    .eq("assigned_to", userId);

  if (updateError) {
    console.error("Erro ao recusar agendamento:", updateError);
    return { error: "Erro ao recusar o agendamento." };
  }

  revalidatePath("/agendamento");
  revalidatePath("/agenda");
  return { success: true };
}

// ─── startRoute ───────────────────────────────────────────────────────────────
// Técnico inicia o deslocamento até o local do serviço.
// status: 'pending' → 'in_progress'

export async function startRoute(
  osId: string
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." };

  const parsed = osIdSchema.safeParse(osId);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Dados inválidos." };

  const userId = authData.user.id;

  const { error: updateError } = await supabase
    .from("service_orders")
    .update({ status: "in_progress" })
    .eq("id", parsed.data)
    .eq("assigned_to", userId)
    .eq("scheduling_status", "confirmed");

  if (updateError) {
    console.error("Erro ao iniciar rota:", updateError);
    return { error: "Erro ao iniciar rota." };
  }

  revalidatePath("/agendamento");
  revalidatePath("/agenda");
  return { success: true };
}

// ─── completeService ──────────────────────────────────────────────────────────
// Técnico finaliza a execução do serviço no local.
// status: 'in_progress' → 'completed' + completed_at = now()

export async function completeService(
  osId: string
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." };

  const parsed = osIdSchema.safeParse(osId);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Dados inválidos." };

  const userId = authData.user.id;

  const { error: updateError } = await supabase
    .from("service_orders")
    .update({
      status:       "completed",
      completed_at: new Date().toISOString(),
    })
    .eq("id", parsed.data)
    .eq("assigned_to", userId)
    .eq("status", "in_progress");

  if (updateError) {
    console.error("Erro ao concluir serviço:", updateError);
    return { error: "Erro ao concluir o serviço." };
  }

  revalidatePath("/agendamento");
  revalidatePath("/agenda");
  return { success: true };
}
