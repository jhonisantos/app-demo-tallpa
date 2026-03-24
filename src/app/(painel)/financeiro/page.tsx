import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DollarSign } from "lucide-react";

export const metadata = { title: "Financeiro | NOXCOM ERP" };

export default async function FinanceiroPage() {
  const supabase = await createClient();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  if (!["gestor", "financeiro", "admin"].includes(profile?.role ?? "")) redirect("/");

  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-violet-50">
        <DollarSign size={40} className="text-violet-600" />
      </div>

      <h1 className="mt-6 text-2xl font-bold tracking-tight text-secondary">
        Financeiro — Em Breve
      </h1>
      <p className="mt-3 max-w-sm text-sm text-muted-foreground">
        O módulo de contas a pagar, contas a receber e DRE está sendo
        desenvolvido e estará disponível na Fase 6.
      </p>

      <span className="mt-6 inline-flex items-center rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700">
        Em Desenvolvimento · Fase 6
      </span>
    </div>
  );
}
