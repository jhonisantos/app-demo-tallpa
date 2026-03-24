"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Menu, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { MobileSidebar } from "@/components/layout/Sidebar";

interface HeaderUser {
  name: string;
  role: string;
}

const ROLE_LABELS: Record<string, string> = {
  admin:        "Administrador",
  gestor:       "Gestor",
  engenharia:   "Engenharia",
  comercial:    "Comercial",
  financeiro:   "Financeiro",
  almoxarifado: "Almoxarifado",
  tecnico:      "Técnico de Campo",
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

export default function Header({ user }: { user: HeaderUser }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-border bg-background px-4 md:px-6">
        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen(true)}
          className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:hidden"
          aria-label="Abrir menu"
        >
          <Menu size={22} />
        </button>

        {/* Spacer on desktop */}
        <div className="hidden lg:block" />

        {/* Right side: user info + logout */}
        <div className="flex items-center gap-3">
          {/* Avatar + nome */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {getInitials(user.name)}
            </div>
            <div className="hidden flex-col sm:flex">
              <span className="text-sm font-medium leading-tight">
                {user.name}
              </span>
              <span className="text-xs leading-tight text-muted-foreground">
                {ROLE_LABELS[user.role] ?? user.role}
              </span>
            </div>
          </div>

          {/* Divisor */}
          <div className="h-6 w-px bg-border" />

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <LogOut size={18} />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>

      {/* Mobile Sidebar */}
      <MobileSidebar
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        role={user.role}
      />
    </>
  );
}
