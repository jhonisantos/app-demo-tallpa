"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  companyFormSchema,
  dealFormSchema,
  updateDealSchema,
  activityFormSchema,
  type CompanyFormData,
  type DealFormData,
} from "@/modules/crm/schemas";

function cleanEmptyStrings(data: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      value === "" ? null : value,
    ])
  );
}

// ─── Guard helper: verifica auth + role do chamador ──────────
async function getCrmCaller() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." as const };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  const role = profile?.role ?? "";
  if (!["gestor", "comercial", "admin"].includes(role)) {
    return { error: "Sem permissão para esta operação." as const };
  }

  return { supabase, role, userId: authData.user.id };
}

// ─── Create Company ──────────────────────────────────────────
export async function createCompany(data: CompanyFormData) {
  const caller = await getCrmCaller();
  if ("error" in caller) return caller;

  const parsed = companyFormSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos" };
  }

  const { error } = await caller.supabase
    .from("companies")
    .insert(cleanEmptyStrings(parsed.data));

  if (error) {
    console.error("Supabase insert error:", error);
    return { error: "Erro ao cadastrar cliente. Tente novamente." };
  }

  revalidatePath("/crm");
  return { success: true as const };
}

// ─── Create Deal ─────────────────────────────────────────────
export async function createDeal(data: unknown) {
  const caller = await getCrmCaller();
  if ("error" in caller) return caller;

  const parsed = dealFormSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos" };
  }

  const insertData = cleanEmptyStrings(parsed.data);
  if (insertData.value === 0) insertData.value = null;

  const { error } = await caller.supabase.from("deals").insert(insertData);

  if (error) {
    console.error("Supabase insert error:", error);
    return { error: "Erro ao criar oportunidade. Tente novamente." };
  }

  revalidatePath("/crm");
  return { success: true as const };
}

// ─── Update Deal ──────────────────────────────────────────────
export async function updateDeal(id: string, data: unknown) {
  const caller = await getCrmCaller();
  if ("error" in caller) return caller;

  const parsed = updateDealSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos" };
  }

  const updateData = cleanEmptyStrings(parsed.data);
  if (updateData.value === 0) updateData.value = null;

  const { error } = await caller.supabase
    .from("deals")
    .update(updateData)
    .eq("id", id);

  if (error) {
    console.error("Supabase update error:", error);
    return { error: "Erro ao atualizar oportunidade. Tente novamente." };
  }

  revalidatePath("/crm");
  return { success: true as const };
}

// ─── Delete Deal ──────────────────────────────────────────────
export async function deleteDeal(id: string) {
  const caller = await getCrmCaller();
  if ("error" in caller) return caller;

  const { error } = await caller.supabase.from("deals").delete().eq("id", id);

  if (error) {
    console.error("Supabase delete error:", error);
    return { error: "Erro ao excluir oportunidade. Tente novamente." };
  }

  revalidatePath("/crm");
  return { success: true as const };
}

// ─── Create Deal Activity ──────────────────────────────────────
export async function createDealActivity(data: unknown) {
  const parsed = activityFormSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos" };
  }

  // Segurança LGPD: role guard — somente equipe comercial/gestão cria atividades
  const caller = await getCrmCaller();
  if ("error" in caller) return caller;
  const { supabase, userId } = caller;

  const insertData = {
    ...cleanEmptyStrings(parsed.data),
    user_id: userId,
  };

  const { error } = await supabase.from("deal_activities").insert(insertData);

  if (error) {
    console.error("Supabase insert activity error:", error);
    return { error: "Erro ao criar atividade. Tente novamente." };
  }

  // Se for chamado de uma página de perfil, precisamos revalidar a rota
  revalidatePath("/crm");
  revalidatePath(`/crm/clientes/[id]`, "layout");
  
  return { success: true };
}
