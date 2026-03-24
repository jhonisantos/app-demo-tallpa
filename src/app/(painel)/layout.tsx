import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";

export default async function PainelLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();

  // Verificação de autenticação
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  // Verificação de role — apenas roles do painel interno têm acesso
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", authData.user.id)
    .single();

  const PAINEL_ROLES = ["gestor", "engenharia", "comercial", "financeiro", "almoxarifado", "admin", "suporte"];
  if (!profile?.role || !PAINEL_ROLES.includes(profile.role)) redirect("/agenda");

  const currentUser = {
    name: profile?.full_name ?? authData.user.email ?? "Usuário",
    role: profile?.role ?? "gestor",
  };

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <Sidebar role={currentUser.role} />

      {/* Main content area */}
      <div className="flex flex-1 flex-col">
        <Header user={currentUser} />
        <main className="flex-1 bg-background p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
