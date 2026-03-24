"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import {
  createMemberSchema,
  updateMemberSchema,
} from "@/modules/team/schemas";

function cleanEmptyStrings(data: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [key, value === "" ? null : value])
  );
}

// ─── Criar Membro da Equipe ───────────────────────────────────────────────────

export async function createTeamMember(
  data: unknown
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return { error: "Não autorizado." };
  }

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  const callerRole = callerProfile?.role ?? "";
  if (!["gestor", "engenharia", "admin"].includes(callerRole)) {
    return { error: "Sem permissão para criar membros." };
  }

  // Regra 6: safeParse obrigatório
  const parsed = createMemberSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos." };
  }

  // Engenharia só pode criar técnicos
  if (callerRole === "engenharia" && parsed.data.role !== "tecnico") {
    return { error: "Engenharia só pode criar usuários do tipo Técnico de Campo." };
  }

  const adminClient = createAdminClient();

  // 1. Cria o usuário via Admin Auth (bypassa RLS + confirma e-mail automaticamente)
  const { data: newUser, error: createUserError } =
    await adminClient.auth.admin.createUser({
      email:    parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
    });

  if (createUserError || !newUser.user) {
    console.error("Erro createUser:", createUserError);
    // Supabase retorna mensagem amigável em inglês — traduzimos os casos mais comuns
    if (createUserError?.message?.includes("already been registered")) {
      return { error: "Este e-mail já está cadastrado." };
    }
    return { error: "Erro ao criar o usuário. Verifique os dados e tente novamente." };
  }

  const userId = newUser.user.id;

  // 2. Insere / atualiza o perfil na tabela profiles (pode já existir como trigger)
  const profileData = cleanEmptyStrings({
    id:        userId,
    full_name: parsed.data.full_name,
    phone:     parsed.data.phone ?? null,
    role:      parsed.data.role,
    status:    "ativo",
  });

  const { error: profileError } = await adminClient
    .from("profiles")
    .upsert(profileData, { onConflict: "id" });

  if (profileError) {
    console.error("Erro upsert profile:", profileError);
    // Usuário já foi criado no Auth — limpa para não deixar órfão
    await adminClient.auth.admin.deleteUser(userId);
    return { error: "Erro ao salvar o perfil do membro." };
  }

  revalidatePath("/configuracoes/equipe");
  return { success: true };
}

// ─── Atualizar Membro ─────────────────────────────────────────────────────────

export async function updateTeamMember(
  memberId: string,
  data: unknown
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return { error: "Não autorizado." };
  }

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  const callerRole = callerProfile?.role ?? "";
  if (!["gestor", "engenharia", "admin"].includes(callerRole)) {
    return { error: "Sem permissão para editar membros." };
  }

  // Regra 6: safeParse obrigatório
  const parsed = updateMemberSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos." };
  }

  // Engenharia só pode atribuir role tecnico
  if (callerRole === "engenharia" && parsed.data.role !== "tecnico") {
    return { error: "Engenharia só pode atribuir o cargo Técnico de Campo." };
  }

  // Regra 7: cleanEmptyStrings antes do UPDATE
  const updateData = cleanEmptyStrings({
    full_name: parsed.data.full_name,
    role:      parsed.data.role,
    phone:     parsed.data.phone ?? null,
  });

  const { error: updateError } = await supabase
    .from("profiles")
    .update(updateData)
    .eq("id", memberId);

  if (updateError) {
    console.error("Erro update profile:", updateError);
    return { error: "Erro ao atualizar o membro." };
  }

  revalidatePath("/configuracoes/equipe");
  return { success: true };
}

// ─── Toggle Status (ativo ↔ inativo) ─────────────────────────────────────────

export async function toggleMemberStatus(
  memberId: string,
  currentStatus: string
): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return { error: "Não autorizado." };
  }

  // Segurança LGPD: verificar role do chamador antes de alterar status de membros
  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  const callerRole = callerProfile?.role ?? "";
  if (!["gestor", "admin"].includes(callerRole)) {
    return { error: "Sem permissão para alterar o status de membros." };
  }

  const newStatus = currentStatus === "ativo" ? "inativo" : "ativo";

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ status: newStatus })
    .eq("id", memberId);

  if (updateError) {
    console.error("Erro toggle status:", updateError);
    return { error: "Erro ao alterar o status do membro." };
  }

  revalidatePath("/configuracoes/equipe");
  return { success: true };
}
