import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ClipboardList, FolderOpen, Users, CheckCircle } from "lucide-react";

export const metadata = { title: "Suporte | NOXCOM ERP" };
export const dynamic = "force-dynamic";

export default async function SupportPage() {
  const supabase = await createClient();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  // Guard estrito: apenas role 'suporte' acessa esta página
  if (profile?.role !== "suporte") redirect("/");

  // ─── Queries somente-leitura (sem dados financeiros, sem CPF/CNPJ) ──────────

  // Contagem de OSs por status
  const { data: osCounts } = await supabase
    .from("service_orders")
    .select("status");

  const counts = {
    total:       osCounts?.length ?? 0,
    pending:     osCounts?.filter((o) => o.status === "pending").length    ?? 0,
    in_progress: osCounts?.filter((o) => o.status === "in_progress").length ?? 0,
    completed:   osCounts?.filter((o) => o.status === "completed").length   ?? 0,
  };

  // OSs recentes (20 últimas) — sem campos financeiros ou pessoais sensíveis
  const { data: recentOrders } = await supabase
    .from("service_orders")
    .select("id, os_number, title, status, scheduling_status, scheduled_at, companies(trading_name)")
    .order("created_at", { ascending: false })
    .limit(20);

  // Projetos ativos — sem budget
  const { data: activeProjects } = await supabase
    .from("projects")
    .select("id, name, status, companies(trading_name)")
    .neq("status", "concluido")
    .order("created_at", { ascending: false })
    .limit(10);

  // Contagem de técnicos ativos
  const { count: techCount } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "tecnico")
    .eq("status", "ativo");

  // ─── KPI cards ───────────────────────────────────────────────────────────────

  const kpiCards = [
    {
      label:  "Total de OSs",
      value:  counts.total,
      icon:   ClipboardList,
      color:  "text-sky-600",
      bg:     "bg-sky-50",
    },
    {
      label:  "Pendentes",
      value:  counts.pending,
      icon:   ClipboardList,
      color:  "text-amber-600",
      bg:     "bg-amber-50",
    },
    {
      label:  "Em andamento",
      value:  counts.in_progress,
      icon:   FolderOpen,
      color:  "text-blue-600",
      bg:     "bg-blue-50",
    },
    {
      label:  "Concluídas",
      value:  counts.completed,
      icon:   CheckCircle,
      color:  "text-emerald-600",
      bg:     "bg-emerald-50",
    },
  ];

  // ─── Status helpers ───────────────────────────────────────────────────────────

  function getStatusLabel(status: string) {
    switch (status) {
      case "pending":     return "Pendente";
      case "in_progress": return "Em andamento";
      case "completed":   return "Concluída";
      case "cancelled":   return "Cancelada";
      default:            return status;
    }
  }

  function getStatusClass(status: string) {
    switch (status) {
      case "pending":     return "bg-zinc-100 text-zinc-600";
      case "in_progress": return "bg-blue-100 text-blue-700";
      case "completed":   return "bg-emerald-100 text-emerald-700";
      case "cancelled":   return "bg-red-100 text-red-600";
      default:            return "bg-zinc-100 text-zinc-600";
    }
  }

  function getProjectStatusLabel(status: string) {
    switch (status) {
      case "em_andamento": return "Em andamento";
      case "concluido":    return "Concluído";
      case "pausado":      return "Pausado";
      default:             return status;
    }
  }

  // ─── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-secondary">
          Painel de Suporte
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Monitoramento operacional — somente leitura
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="flex flex-col gap-2 rounded-xl border bg-card p-4 shadow-sm"
          >
            <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.bg}`}>
              <card.icon size={18} className={card.color} />
            </div>
            <div>
              <p className="text-2xl font-bold">{card.value}</p>
              <p className="text-xs text-muted-foreground">{card.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Técnicos ativos */}
      <div className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-sm">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50">
          <Users size={18} className="text-rose-600" />
        </div>
        <div>
          <p className="text-lg font-bold">{techCount ?? 0}</p>
          <p className="text-xs text-muted-foreground">Técnicos ativos</p>
        </div>
      </div>

      {/* OSs Recentes */}
      <div>
        <h2 className="mb-3 text-base font-semibold text-secondary">
          Ordens de Serviço recentes
        </h2>
        {!recentOrders || recentOrders.length === 0 ? (
          <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
            Nenhuma OS encontrada.
          </p>
        ) : (
          <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">OS</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Título</th>
                  <th className="hidden px-4 py-3 text-left font-medium text-muted-foreground sm:table-cell">
                    Cliente
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      #{order.os_number}
                    </td>
                    <td className="px-4 py-3 font-medium">{order.title}</td>
                    <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">
                      {(order.companies as { trading_name?: string } | null)?.trading_name ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${getStatusClass(order.status)}`}
                      >
                        {getStatusLabel(order.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Projetos Ativos */}
      <div>
        <h2 className="mb-3 text-base font-semibold text-secondary">
          Projetos em andamento
        </h2>
        {!activeProjects || activeProjects.length === 0 ? (
          <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
            Nenhum projeto ativo encontrado.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {activeProjects.map((project) => (
              <div
                key={project.id}
                className="flex flex-col gap-1 rounded-xl border bg-card p-4 shadow-sm"
              >
                <p className="font-semibold">{project.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(project.companies as { trading_name?: string } | null)?.trading_name ?? "—"}
                </p>
                <span className="mt-1 w-fit rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                  {getProjectStatusLabel(project.status)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
