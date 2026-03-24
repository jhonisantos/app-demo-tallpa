import { createClient } from "@/lib/supabase/server";
import type { ServiceOrderAgenda, Technician, BlockReason } from "./schemas";

/**
 * Retorna todas as OSs sem data agendada e com status 'pending' (backlog de despacho).
 * Inclui dados da empresa via JOIN.
 */
export async function getBacklogOrders(): Promise<ServiceOrderAgenda[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("service_orders")
    .select("*, companies(trading_name, city)")
    .is("scheduled_at", null)
    .eq("status", "pending")
    .order("os_number", { ascending: true });

  if (error || !data) return [];
  return data as unknown as ServiceOrderAgenda[];
}

/**
 * Retorna técnicos ativos para o grid de despacho.
 * Busca na tabela `profiles` WHERE status = 'ativo' AND role = 'tecnico'.
 */
export async function getActiveTechnicians(): Promise<Technician[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url")
    .eq("status", "ativo")
    .eq("role", "tecnico")
    .order("full_name");
  if (error || !data) return [];
  return data as Technician[];
}

/**
 * Retorna os motivos de bloqueio de capacidade cadastrados
 * (ex: "Atestado", "Férias", "Treinamento").
 */
export async function getBlockReasons(): Promise<BlockReason[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("block_reasons")
    .select("id, name, color")
    .order("name", { ascending: true });

  if (error || !data) return [];
  return data as BlockReason[];
}
