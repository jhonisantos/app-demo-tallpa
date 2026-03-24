import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import { TeamTable } from "@/modules/team/TeamTable";
import type { TeamMember, TeamRole } from "@/modules/team/schemas";

export const metadata = { title: "Gestão de Equipe — NOXCOM ERP" };

export default async function EquipePage() {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    redirect("/login");
  }

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  const callerRole = callerProfile?.role ?? "";
  if (!["gestor", "engenharia", "admin"].includes(callerRole)) redirect("/");

  // Busca profiles + usuários auth em paralelo
  const adminClient = createAdminClient();

  let profilesQuery = supabase
    .from("profiles")
    .select("id, full_name, role, phone, status, created_at");

  // Engenharia visualiza apenas técnicos
  if (callerRole === "engenharia") {
    profilesQuery = profilesQuery.eq("role", "tecnico");
  }

  const [profilesResult, usersResult] = await Promise.all([
    profilesQuery.order("full_name", { ascending: true }),
    adminClient.auth.admin.listUsers({ perPage: 1000 }),
  ]);

  if (profilesResult.error) {
    console.error("Erro ao buscar profiles:", profilesResult.error);
  }

  // Monta mapa userId → email
  const emailMap = new Map<string, string>();
  for (const user of usersResult.data?.users ?? []) {
    if (user.email) emailMap.set(user.id, user.email);
  }

  const members: TeamMember[] = (profilesResult.data ?? []).map((p) => ({
    id:         p.id,
    full_name:  p.full_name ?? "Sem nome",
    email:      emailMap.get(p.id) ?? "—",
    role:       (p.role ?? "tecnico") as TeamRole,
    phone:      p.phone ?? null,
    status:     p.status ?? "ativo",
    created_at: p.created_at,
  }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Breadcrumb */}
      <nav className="mb-6 text-sm text-muted-foreground">
        <span>Configurações</span>
        <span className="mx-1.5">/</span>
        <span className="font-medium text-foreground">Equipe</span>
      </nav>

      <TeamTable members={members} currentUserRole={callerRole} />
    </div>
  );
}
