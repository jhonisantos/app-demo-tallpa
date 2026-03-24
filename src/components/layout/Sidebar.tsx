"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  HardHat,
  Calendar,
  Package,
  DollarSign,
  UserCog,
  Headphones,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/crm", label: "CRM", icon: Users },
  { href: "/obras", label: "Obras", icon: HardHat },
  { href: "/agendamento", label: "Agenda", icon: Calendar },
  { href: "/estoque", label: "Estoque", icon: Package },
  { href: "/financeiro", label: "Financeiro", icon: DollarSign },
  { href: "/configuracoes/equipe", label: "Equipe", icon: UserCog },
  { href: "/suporte", label: "Suporte", icon: Headphones },
];

const ROLE_NAV_ACCESS: Record<string, string[]> = {
  gestor:       ["/", "/crm", "/obras", "/agendamento", "/estoque", "/financeiro", "/configuracoes/equipe"],
  engenharia:   ["/", "/obras", "/agendamento", "/configuracoes/equipe"],
  comercial:    ["/", "/crm"],
  financeiro:   ["/", "/financeiro"],
  almoxarifado: ["/", "/estoque"],
  admin:        ["/", "/crm", "/obras", "/agendamento", "/estoque", "/financeiro", "/configuracoes/equipe"],
  suporte:      ["/", "/suporte"],
};

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  role: string;
}

export function SidebarContent({
  collapsed,
  onToggle,
  role,
}: {
  collapsed: boolean;
  onToggle: () => void;
  role: string;
}) {
  const pathname = usePathname();
  const allowedHrefs = ROLE_NAV_ACCESS[role] ?? ["/"];
  const visibleItems = navItems.filter((item) => allowedHrefs.includes(item.href));

  return (
    <div className="flex h-full flex-col bg-secondary text-white">
      {/* Logo */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        {!collapsed && (
          <span className="text-lg font-bold tracking-wide">Noxcom ERP</span>
        )}
        <button
          onClick={onToggle}
          className="hidden rounded-md p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white lg:flex"
          aria-label={collapsed ? "Expandir menu" : "Colapsar menu"}
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-2 py-4">
        {visibleItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-white"
                  : "text-white/70 hover:bg-white/10 hover:text-white"
              )}
              title={collapsed ? item.label : undefined}
            >
              <item.icon size={20} className="shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-white/10 px-4 py-3">
        {!collapsed && (
          <p className="text-[10px] uppercase tracking-widest text-white/40">
            © {new Date().getFullYear()} NOXCOM
          </p>
        )}
      </div>
    </div>
  );
}

export function MobileSidebar({ isOpen, onClose, role }: SidebarProps) {
  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Slide-in panel */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 transform bg-secondary transition-transform duration-300 ease-in-out lg:hidden",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-3 top-4 rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
          aria-label="Fechar menu"
        >
          <X size={20} />
        </button>

        <SidebarContent collapsed={false} onToggle={() => {}} role={role} />
      </aside>
    </>
  );
}

export default function Sidebar({ role }: { role: string }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "hidden h-screen sticky top-0 shrink-0 border-r border-white/10 transition-all duration-300 lg:flex",
        collapsed ? "w-[68px]" : "w-64"
      )}
    >
      <SidebarContent
        collapsed={collapsed}
        onToggle={() => setCollapsed(!collapsed)}
        role={role}
      />
    </aside>
  );
}
