import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Users, HardHat, Package, DollarSign, Calendar, UserCog } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

const allCards = [
  {
    href: "/crm",
    label: "CRM",
    description: "Gestão de Clientes",
    icon: Users,
    color: "text-primary",
    bg: "bg-primary/10",
  },
  {
    href: "/obras",
    label: "Obras",
    description: "Projetos e Obras",
    icon: HardHat,
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  {
    href: "/agendamento",
    label: "Agenda",
    description: "Despacho de Técnicos",
    icon: Calendar,
    color: "text-sky-600",
    bg: "bg-sky-50",
  },
  {
    href: "/financeiro",
    label: "Financeiro",
    description: "Contas e DRE",
    icon: DollarSign,
    color: "text-violet-600",
    bg: "bg-violet-50",
  },
  {
    href: "/estoque",
    label: "Estoque",
    description: "Materiais e Bobinas",
    icon: Package,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  {
    href: "/configuracoes/equipe",
    label: "Equipe",
    description: "Gestão de Pessoas",
    icon: UserCog,
    color: "text-rose-600",
    bg: "bg-rose-50",
  },
];

const CARD_ACCESS: Record<string, string[]> = {
  "/crm":                  ["gestor", "comercial", "admin"],
  "/obras":                ["gestor", "engenharia", "admin"],
  "/agendamento":          ["gestor", "engenharia", "admin"],
  "/financeiro":           ["gestor", "financeiro", "admin"],
  "/estoque":              ["gestor", "almoxarifado", "admin"],
  "/configuracoes/equipe": ["gestor", "engenharia", "admin"],
};

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  const role = profile?.role ?? "gestor";

  const visibleCards = allCards.filter((card) =>
    (CARD_ACCESS[card.href] ?? []).includes(role)
  );

  return (
    <div className="flex flex-col items-center px-4 py-12">
      {/* Logo */}
      <Image
        src="/logo-noxcom.png"
        alt="Logo NOXCOM"
        width={320}
        height={120}
        className="object-contain w-auto h-20"
        priority
      />

      {/* Welcome */}
      <h1 className="mt-6 text-2xl font-bold tracking-tight text-secondary">
        Bem-vindo ao NOXCOM ERP
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Selecione um módulo para começar
      </p>

      {/* Shortcut Cards */}
      <div className="mt-10 grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleCards.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group flex flex-col items-center gap-3 rounded-xl border bg-card p-6 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
          >
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-lg ${item.bg}`}
            >
              <item.icon size={24} className={item.color} />
            </div>
            <div className="text-center">
              <h3 className="font-semibold text-card-foreground">
                {item.label}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {item.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
