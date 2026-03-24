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
    <div
      className="flex h-full flex-col border-r border-white/8"
      style={{ background: "#111318" }}
    >
      {/* Logo Tallpa */}
      <div className="flex h-16 items-center justify-between border-b border-white/8 px-4">
        {!collapsed && (
          <div className="flex items-center gap-2.5">
            {/* Ícone */}
            <div
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
              style={{
                background: "linear-gradient(135deg, #00C2FF 0%, #3B82F6 100%)",
                boxShadow: "0 0 12px rgba(0,194,255,0.4)",
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="text-white">
                <path
                  d="M12 2L20 7V17L12 22L4 17V7L12 2Z"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <span
                className="text-base font-extrabold tracking-widest text-white"
                style={{ fontFamily: "var(--font-geist), var(--font-inter), sans-serif" }}
              >
                TALLPA
              </span>
              <p className="text-[8px] font-medium uppercase tracking-[0.25em] text-[#00C2FF] leading-none">
                Solutions
              </p>
            </div>
          </div>
        )}
        {collapsed && (
          <div
            className="mx-auto flex h-7 w-7 items-center justify-center rounded-md"
            style={{
              background: "linear-gradient(135deg, #00C2FF 0%, #3B82F6 100%)",
              boxShadow: "0 0 12px rgba(0,194,255,0.4)",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="text-white">
              <path
                d="M12 2L20 7V17L12 22L4 17V7L12 2Z"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
        <button
          onClick={onToggle}
          className="hidden rounded-md p-1.5 text-white/40 transition-colors hover:bg-white/8 hover:text-white lg:flex"
          aria-label={collapsed ? "Expandir menu" : "Colapsar menu"}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 px-2 py-4">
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
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                isActive
                  ? "border-l-2 border-[#00C2FF] bg-[#00C2FF]/8 pl-[10px] text-[#00C2FF]"
                  : "text-[#9CA3AF] hover:bg-white/5 hover:text-white"
              )}
              title={collapsed ? item.label : undefined}
            >
              <item.icon
                size={18}
                className={cn("shrink-0", isActive && "drop-shadow-[0_0_6px_rgba(0,194,255,0.6)]")}
              />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-white/8 px-4 py-3">
        {!collapsed && (
          <p className="text-[10px] uppercase tracking-widest text-white/20">
            © {new Date().getFullYear()} TALLPA
          </p>
        )}
      </div>
    </div>
  );
}

export function MobileSidebar({ isOpen, onClose, role }: SidebarProps) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out lg:hidden",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <button
          onClick={onClose}
          className="absolute right-3 top-4 rounded-md p-1.5 text-white/40 hover:bg-white/8 hover:text-white"
          aria-label="Fechar menu"
        >
          <X size={18} />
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
        "hidden h-screen sticky top-0 shrink-0 transition-all duration-300 lg:flex",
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
