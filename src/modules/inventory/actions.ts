"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import {
  createProductSchema,
  createStockLocationSchema,
  stockMovementSchema,
} from "@/modules/inventory/schemas";

// REGRA 7: converte strings vazias para null antes de INSERT/UPDATE
function cleanEmptyStrings(data: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [key, value === "" ? null : value])
  );
}

// ─── Criar Produto ─────────────────────────────────────────────────────────────

export async function createProduct(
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
  if (!["gestor", "almoxarifado", "admin"].includes(callerRole)) {
    return { error: "Sem permissão para cadastrar produtos." };
  }

  // REGRA 6: safeParse obrigatório
  const parsed = createProductSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos." };
  }

  // REGRA 7: cleanEmptyStrings antes do INSERT
  const productData = cleanEmptyStrings({
    name:        parsed.data.name,
    sku:         parsed.data.sku ?? null,
    type:        parsed.data.type,
    unit:        parsed.data.unit,
    unit_cost:   parsed.data.unit_cost ?? null,
    min_stock:   parsed.data.min_stock ?? 0,
    description: parsed.data.description ?? null,
  });

  const { error: insertError } = await supabase
    .from("products")
    .insert(productData);

  if (insertError) {
    console.error("Erro insert product:", insertError);
    // Código 23505 = violação de UNIQUE (SKU duplicado)
    if (insertError.code === "23505") {
      return { error: "Já existe um produto com este SKU." };
    }
    return { error: "Erro ao cadastrar o produto. Tente novamente." };
  }

  revalidatePath("/estoque");
  return { success: true };
}

// ─── Criar Localização de Estoque ──────────────────────────────────────────────

export async function createStockLocation(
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
  if (!["gestor", "almoxarifado", "admin"].includes(callerRole)) {
    return { error: "Sem permissão para criar localizações de estoque." };
  }

  // REGRA 6: safeParse obrigatório
  const parsed = createStockLocationSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos." };
  }

  // Regra de negócio: Estoque de cada técnico exige technician_id
  if (parsed.data.type === "tecnico" && !parsed.data.technician_id) {
    return { error: "Selecione o técnico para criar o estoque individual." };
  }

  // REGRA 7: cleanEmptyStrings antes do INSERT
  const locationData = cleanEmptyStrings({
    name:          parsed.data.name,
    type:          parsed.data.type,
    technician_id: parsed.data.technician_id ?? null,
  });

  const { error: insertError } = await supabase
    .from("stock_locations")
    .insert(locationData);

  if (insertError) {
    console.error("Erro insert stock_location:", insertError);
    // Código 23505 = violação de UNIQUE (uq_technician_stock — técnico já tem estoque)
    if (insertError.code === "23505") {
      return { error: "Este técnico já possui um estoque individual cadastrado." };
    }
    return { error: "Erro ao criar a localização de estoque. Tente novamente." };
  }

  revalidatePath("/estoque");
  return { success: true };
}

// ─── Registrar Movimentação de Estoque ─────────────────────────────────────────
//
// Fluxo de escrita:
//   1. Validação de auth e role
//   2. safeParse + validação de localização por tipo de movimentação
//   3. Pre-flight: verifica saldo disponível em from_location (antes de qualquer escrita)
//   4. INSERT em stock_movements (log imutável)
//   5. UPSERT em inventory_stock para to_location (incremento)
//   6. UPSERT em inventory_stock para from_location (decremento)
//
// Sobre atomicidade: as etapas 4–6 são queries sequenciais, não atômicas.
// TODO: Criar database trigger `trg_update_inventory_stock_on_movement` no Supabase
//       para garantir que o saldo consolidado (inventory_stock) seja atualizado
//       dentro da mesma transação da inserção em stock_movements, eliminando a
//       possibilidade de inconsistência em concorrência.
//
// Sobre RLS em inventory_stock: a política atual permite que o role 'tecnico'
// apenas leia inventory_stock. O upsert de saldo é feito via adminClient
// (service role), pois a action já validou a identidade e as permissões do
// chamador antes de qualquer escrita — mesmo padrão de team/actions.ts.

export async function registerStockMovement(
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
  // Técnico pode registrar apenas consumo; gestor e almoxarifado têm acesso total
  if (!["gestor", "almoxarifado", "tecnico", "admin"].includes(callerRole)) {
    return { error: "Sem permissão para registrar movimentações de estoque." };
  }

  // REGRA 6: safeParse obrigatório
  const parsed = stockMovementSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dados inválidos." };
  }

  // Regra de negócio: técnico só pode registrar baixas de consumo
  if (callerRole === "tecnico" && parsed.data.movement_type !== "consumption") {
    return { error: "Técnicos só podem registrar baixas de material." };
  }

  // Validação de localização por tipo de movimentação
  if (parsed.data.movement_type === "entry" && !parsed.data.to_location) {
    return { error: "Entrada de estoque exige uma localização de destino." };
  }
  if (parsed.data.movement_type === "consumption" && !parsed.data.from_location) {
    return { error: "Baixa de material exige uma localização de origem." };
  }
  if (
    parsed.data.movement_type === "transfer" &&
    (!parsed.data.from_location || !parsed.data.to_location)
  ) {
    return { error: "Transferência exige localização de origem e destino." };
  }

  const { product_id, from_location, to_location, quantity } = parsed.data;

  // ── Pre-flight: verifica saldo disponível antes de qualquer escrita ──────────
  if (from_location) {
    const { data: fromStock } = await supabase
      .from("inventory_stock")
      .select("quantity")
      .eq("product_id", product_id)
      .eq("location_id", from_location)
      .maybeSingle();

    const available = fromStock?.quantity ?? 0;
    if (available < quantity) {
      return {
        error: `Saldo insuficiente. Disponível: ${available}, solicitado: ${quantity}.`,
      };
    }
  }

  // ── 1. Inserir log imutável de movimentação ──────────────────────────────────
  // REGRA 7: cleanEmptyStrings antes do INSERT
  const movementData = cleanEmptyStrings({
    product_id,
    from_location:     from_location ?? null,
    to_location:       to_location ?? null,
    quantity,
    movement_type:     parsed.data.movement_type,
    unit_cost:         parsed.data.unit_cost ?? null,
    service_order_id:  parsed.data.service_order_id ?? null,
    project_id:        parsed.data.project_id ?? null,
    created_by:        authData.user.id,
    notes:             parsed.data.notes ?? null,
  });

  const { error: movementError } = await supabase
    .from("stock_movements")
    .insert(movementData);

  if (movementError) {
    console.error("Erro insert stock_movement:", movementError);
    return { error: "Erro ao registrar a movimentação. Tente novamente." };
  }

  // ── 2–3. Atualizar saldo consolidado em inventory_stock ──────────────────────
  // Usa adminClient para contornar a política RLS que restringe UPDATE para
  // o role 'tecnico'. A segurança é garantida pelas validações acima.
  const adminClient = createAdminClient();

  // Incrementa saldo no destino (entry e transfer)
  if (to_location) {
    const { data: toStock } = await supabase
      .from("inventory_stock")
      .select("quantity")
      .eq("product_id", product_id)
      .eq("location_id", to_location)
      .maybeSingle();

    const newToQty = (toStock?.quantity ?? 0) + quantity;

    const { error: toUpsertError } = await adminClient
      .from("inventory_stock")
      .upsert(
        { product_id, location_id: to_location, quantity: newToQty },
        { onConflict: "product_id,location_id" }
      );

    if (toUpsertError) {
      console.error("Erro upsert inventory_stock (to_location):", toUpsertError);
      // Movimento já foi gravado — avisa sem reverter (requer trigger para atomicidade)
      return {
        error:
          "Movimentação gravada, mas houve falha ao atualizar o saldo de destino. Contate o suporte.",
      };
    }
  }

  // Decrementa saldo na origem (transfer e consumption)
  if (from_location) {
    const { data: fromStock } = await supabase
      .from("inventory_stock")
      .select("quantity")
      .eq("product_id", product_id)
      .eq("location_id", from_location)
      .maybeSingle();

    const newFromQty = (fromStock?.quantity ?? 0) - quantity;

    const { error: fromUpsertError } = await adminClient
      .from("inventory_stock")
      .upsert(
        { product_id, location_id: from_location, quantity: newFromQty },
        { onConflict: "product_id,location_id" }
      );

    if (fromUpsertError) {
      console.error("Erro upsert inventory_stock (from_location):", fromUpsertError);
      return {
        error:
          "Movimentação gravada, mas houve falha ao atualizar o saldo de origem. Contate o suporte.",
      };
    }
  }

  revalidatePath("/estoque");
  return { success: true };
}
