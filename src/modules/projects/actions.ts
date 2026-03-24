"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import {
  projectPhaseFormSchema,
  updateProjectPhaseSchema,
  updateProjectDatesSchema,
} from "@/modules/projects/schemas";

// ─── Guard helper: verifica auth + role do chamador ──────────
async function getProjectsCaller() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { error: "Não autorizado." as const };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  const role = profile?.role ?? "";
  if (!["gestor", "engenharia", "admin"].includes(role)) {
    return { error: "Sem permissão para esta operação." as const };
  }

  return { supabase, userId: authData.user.id };
}

/**
 * Módulo de Obras: Transição Venda -> Operação (Handoff)
 * Cria um projeto novo baseado nos dados de uma oportunidade fechada.
 */
export async function createProjectFromDeal(dealId: string) {
  const caller = await getProjectsCaller();
  if ("error" in caller) return caller;

  const { supabase, userId } = caller;

  // 2. Buscar dados da Oportunidade
  const { data: deal, error: dealError } = await supabase
    .from("deals")
    .select("title, company_id, value")
    .eq("id", dealId)
    .single();

  if (dealError || !deal) {
    return { error: "Oportunidade não encontrada." };
  }

  // 3. Checar se já existe projeto atrelado (trava de segurança back-end)
  const { data: existingProject } = await supabase
    .from("projects")
    .select("id")
    .eq("deal_id", dealId)
    .single();

  if (existingProject) {
    return { error: "Esta oportunidade já possui uma obra gerada vinculada." };
  }

  // 4. Inserir a nova Obra (Projeto)
  const { data: newProject, error: insertError } = await supabase
    .from("projects")
    .insert({
      name: deal.title,                // Titulo da Obra herda o titulo do Deal
      deal_id: dealId,                 // Vínculo Handoff
      company_id: deal.company_id,     // Cliente dono
      manager_id: userId,              // Autor/engenheiro criando
      status: "draft",                 // Nasce como Rascunho
      budget: null,                    // Orçamento definido pela engenharia, não herdado do CRM
    })
    .select("id")
    .single();

  if (insertError) {
    console.error("Erro insert project:", insertError);
    return { error: "Erro ao gerar a Obra no banco de dados." };
  }

  // Revalida CRM e a lista de Obras
  revalidatePath("/crm");
  revalidatePath(`/crm/clientes/${deal.company_id}`);
  revalidatePath("/obras");

  return { success: true, projectId: newProject.id };
}

/**
 * Cria uma nova fase dentro de um projeto existente.
 */
export async function createProjectPhase(projectId: string, data: unknown) {
  const caller = await getProjectsCaller();
  if ("error" in caller) return caller;

  const { supabase } = caller;

  const parsed = projectPhaseFormSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos." };
  }

  // Calcula próximo order_index baseado no total de fases existentes
  const { count } = await supabase
    .from("project_phases")
    .select("*", { count: "exact", head: true })
    .eq("project_id", projectId);

  const orderIndex = count ?? 0;

  const { error: insertError } = await supabase.from("project_phases").insert({
    project_id: projectId,
    name: parsed.data.name,
    description: parsed.data.description || null,
    start_date: parsed.data.start_date || null,
    end_date: parsed.data.end_date || null,
    estimated_cost: parsed.data.estimated_cost ?? null,
    status: "pending",
    order_index: orderIndex,
  });

  if (insertError) {
    console.error("Erro insert project_phase:", insertError);
    return { error: "Erro ao criar a fase no banco de dados." };
  }

  revalidatePath(`/obras/${projectId}`);
  return { success: true };
}

/**
 * Atualiza os campos editáveis de uma fase existente.
 */
export async function updateProjectPhase(
  phaseId: string,
  projectId: string,
  data: unknown
) {
  const caller = await getProjectsCaller();
  if ("error" in caller) return caller;

  const { supabase } = caller;

  const parsed = updateProjectPhaseSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos." };
  }

  const { error: updateError } = await supabase
    .from("project_phases")
    .update({
      name: parsed.data.name,
      description: parsed.data.description || null,
      start_date: parsed.data.start_date || null,
      end_date: parsed.data.end_date || null,
      estimated_cost: parsed.data.estimated_cost ?? null,
      status: parsed.data.status,
    })
    .eq("id", phaseId);

  if (updateError) {
    console.error("Erro update project_phase:", updateError);
    return { error: "Erro ao atualizar a fase." };
  }

  revalidatePath(`/obras/${projectId}`);
  return { success: true };
}

/**
 * Atualiza as datas macro do projeto (início e conclusão previstos).
 */
export async function updateProjectDates(projectId: string, data: unknown) {
  const caller = await getProjectsCaller();
  if ("error" in caller) return caller;

  const { supabase } = caller;

  const parsed = updateProjectDatesSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos." };
  }

  const { error: updateError } = await supabase
    .from("projects")
    .update({
      start_date: parsed.data.start_date || null,
      end_date: parsed.data.end_date || null,
    })
    .eq("id", projectId);

  if (updateError) {
    console.error("Erro update project dates:", updateError);
    return { error: "Erro ao atualizar as datas do projeto." };
  }

  revalidatePath(`/obras/${projectId}`);
  return { success: true };
}
