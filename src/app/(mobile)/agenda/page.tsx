export const revalidate = 0;
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTodayOrders } from "@/modules/mobile/queries";
import { AgendaMobile } from "@/modules/mobile/AgendaMobile";
import { ROLE_LABELS } from "@/modules/team/schemas";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default async function AgendaMobilePage() {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", authData.user.id)
    .single();

  // Guard: apenas técnicos acessam o PWA mobile
  if (profile?.role !== "tecnico") redirect("/");

  const orders = await getTodayOrders(authData.user.id);

  const techName = profile?.full_name ?? authData.user.email ?? "Técnico";
  const roleLabel = ROLE_LABELS[profile?.role as keyof typeof ROLE_LABELS] ?? "Técnico de Campo";
  const todayLabel = format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR });

  return (
    <div className="flex flex-col gap-0">
      {/* Cabeçalho da página */}
      <div className="sticky top-0 z-10 border-b bg-background px-4 py-4">
        <p className="text-xs font-medium text-muted-foreground">
          Olá, {techName} · {roleLabel}
        </p>
        <h1 className="mt-0.5 text-xl font-bold tracking-tight">Agenda do Dia</h1>
        <p className="text-sm capitalize text-muted-foreground">{todayLabel}</p>
      </div>

      {/* Lista de OSs */}
      <AgendaMobile orders={orders} />
    </div>
  );
}
