// DSAR — Data Subject Access Request (LGPD Art. 18 II)
// GET /api/privacy/export
// Retorna todos os dados pessoais do usuário autenticado em formato JSON.
// Apenas o próprio usuário pode exportar seus dados.

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const supabase = await createClient();

  // Verificar autenticação
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const userId = authData.user.id;

  // Coletar dados do próprio usuário em paralelo
  // Não expõe dados de terceiros — apenas os dados do auth.uid() logado
  const [profileResult, ordersResult, consentResult] = await Promise.all([
    // Perfil do usuário
    supabase
      .from("profiles")
      .select("id, full_name, role, status, created_at")
      .eq("id", userId)
      .single(),

    // OSs atribuídas ao usuário (técnico)
    supabase
      .from("service_orders")
      .select("id, os_number, title, status, scheduling_status, scheduled_at, completed_at, created_at")
      .eq("assigned_to", userId)
      .order("created_at", { ascending: false }),

    // Registros de consentimento do usuário
    supabase
      .from("consent_records")
      .select("id, consent_type, consent_given, service_order_id, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  // Montar payload DSAR
  const exportData = {
    exported_at:  new Date().toISOString(),
    user_id:      userId,
    data: {
      profile:         profileResult.data  ?? null,
      service_orders:  ordersResult.data   ?? [],
      consent_records: consentResult.data  ?? [],
    },
  };

  // Retornar como download JSON
  // Cache-Control: no-store impede cache de dados pessoais em CDN/proxy
  return new NextResponse(JSON.stringify(exportData, null, 2), {
    status: 200,
    headers: {
      "Content-Type":        "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="dsar-${userId}.json"`,
      "Cache-Control":       "no-store",
    },
  });
}
