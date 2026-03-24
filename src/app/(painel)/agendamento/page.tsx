import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CalendarDays } from "lucide-react";
import {
  getBacklogOrders,
  getActiveTechnicians,
  getBlockReasons,
} from "@/modules/agenda/queries";
import AgendaBoard from "@/modules/agenda/AgendaBoard";

export const metadata = {
  title: "Agenda de Despacho | Noxcom ERP",
};

export default async function AgendamentoPage() {
  const supabase = await createClient();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  if (!["gestor", "engenharia", "admin"].includes(profile?.role ?? "")) redirect("/");

  const [backlog, technicians, blockReasons] = await Promise.all([
    getBacklogOrders(),
    getActiveTechnicians(),
    getBlockReasons(),
  ]);

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 border-b px-6 py-4">
        <CalendarDays className="h-5 w-5 text-muted-foreground" />
        <h1 className="text-xl font-semibold text-foreground">
          Agenda de Despacho
        </h1>
      </div>

      {/* Board — ocupa o restante da altura disponível */}
      <div className="flex-1 overflow-hidden">
        <AgendaBoard
          backlog={backlog}
          technicians={technicians}
          blockReasons={blockReasons}
        />
      </div>
    </div>
  );
}
