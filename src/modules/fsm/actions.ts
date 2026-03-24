"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { createServiceOrderSchema } from "@/modules/fsm/schemas";

function cleanEmptyStrings(data: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [key, value === "" ? null : value])
  );
}

/**
 * Cria uma nova Ordem de Serviço vinculada a uma fase de obra.
 */
export async function createServiceOrder(
  phaseId: string,
  projectId: string,
  companyId: string | null,
  data: unknown
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return { error: "Não autorizado." };
  }

  // Segurança LGPD: verificar role do chamador — somente equipe interna cria OSs
  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  const callerRole = callerProfile?.role ?? "";
  if (!["gestor", "engenharia", "admin"].includes(callerRole)) {
    return { error: "Sem permissão para criar Ordens de Serviço." };
  }

  // Regra 6: safeParse obrigatório
  const parsed = createServiceOrderSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos." };
  }

  // Regra 7: cleanEmptyStrings antes do INSERT
  const insertData = cleanEmptyStrings({
    phase_id:    phaseId,
    project_id:  projectId,
    company_id:  companyId,
    title:       parsed.data.title,
    description: parsed.data.description ?? null,
    scheduled_at: parsed.data.scheduled_at ?? null,
    status:      "pending",
  });

  const { error: insertError } = await supabase
    .from("service_orders")
    .insert(insertData);

  if (insertError) {
    console.error("Erro insert service_order:", insertError);
    return { error: "Erro ao criar a Ordem de Serviço." };
  }

  revalidatePath(`/obras/${projectId}`);
  return { success: true };
}
