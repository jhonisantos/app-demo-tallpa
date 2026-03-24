import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Package } from "lucide-react";

export const metadata = { title: "Estoque | NOXCOM ERP" };

export default async function EstoquePage() {
  const supabase = await createClient();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  if (!["gestor", "almoxarifado", "admin"].includes(profile?.role ?? "")) redirect("/");

  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-emerald-50">
        <Package size={40} className="text-emerald-600" />
      </div>

      <h1 className="mt-6 text-2xl font-bold tracking-tight text-secondary">
        Estoque — Em Breve
      </h1>
      <p className="mt-3 max-w-sm text-sm text-muted-foreground">
        O módulo de controle de materiais, bobinas e almoxarifado está sendo
        desenvolvido e estará disponível na Fase 6.
      </p>

      <span className="mt-6 inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
        Em Desenvolvimento · Fase 6
      </span>
    </div>
  );
}
