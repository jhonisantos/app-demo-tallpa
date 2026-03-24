import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProjectDetails, { type ProjectWithDetails } from "@/modules/projects/ProjectDetails";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("name")
    .eq("id", id)
    .single();
  return { title: data ? `${data.name} | Noxcom ERP` : "Obra | Noxcom ERP" };
}

export default async function ObraDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  const { data: guardProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  if (!["gestor", "engenharia", "admin"].includes(guardProfile?.role ?? "")) redirect("/");

  const { data: project, error } = await supabase
    .from("projects")
    .select("*, companies(trading_name), project_phases(*)")
    .eq("id", id)
    .order("order_index", { referencedTable: "project_phases", ascending: true })
    .single();

  if (error || !project) {
    notFound();
  }

  return <ProjectDetails project={project as unknown as ProjectWithDetails} />;
}
