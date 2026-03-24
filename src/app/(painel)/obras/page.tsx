import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { HardHat } from "lucide-react";
import ProjectsGrid, { type ProjectWithCompany } from "@/modules/projects/ProjectsGrid";

export const metadata = {
  title: "Dashboard de Obras | Noxcom ERP",
};

export default async function ObrasPage() {
  const supabase = await createClient();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  if (!["gestor", "engenharia", "admin"].includes(profile?.role ?? "")) redirect("/");

  // Buscar Projetos na base de dados com JOIN em companies
  const { data: projects, error } = await supabase
    .from("projects")
    .select("*, companies(trading_name)")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erro ao carregar Obras:", error);
  }

  // Typecast devido à natureza de JOINs do Supabase
  const typedProjects = (projects as unknown as ProjectWithCompany[]) || [];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50 dark:bg-background/95">
      <div className="flex-1 space-y-6 lg:p-10 p-4">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
              <HardHat className="h-8 w-8 text-primary" />
              Painel de Obras
            </h1>
            <p className="text-muted-foreground mt-1 text-sm md:text-base">
              Gerencie ativamente a engenharia e execução (FSM) dos seus contratos.
            </p>
          </div>
        </div>

        {/* Content Section (Regra 3 PRD: Interface delegada ao Client Component Grid) */}
        <ProjectsGrid projects={typedProjects} />
      </div>
    </div>
  );
}
