"use client";

import { useState, useOptimistic, useTransition, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { UserCog, UserPlus, Loader2, PencilLine, UserCheck, UserX, Phone, Mail } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

import {
  createMemberSchema,
  updateMemberSchema,
  TEAM_ROLES,
  ROLE_LABELS,
  type CreateMemberData,
  type UpdateMemberData,
  type TeamMember,
} from "./schemas";
import {
  createTeamMember,
  updateTeamMember,
  toggleMemberStatus,
} from "./actions";

// ─── Helpers de UI ────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const isAtivo = status === "ativo";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        isAtivo
          ? "bg-green-100 text-green-800"
          : "bg-zinc-100 text-zinc-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${isAtivo ? "bg-green-500" : "bg-zinc-400"}`}
      />
      {isAtivo ? "Ativo" : "Inativo"}
    </span>
  );
}

function RoleBadge({ role }: { role: string }) {
  const colors: Record<string, string> = {
    gestor:       "bg-purple-100 text-purple-800",
    engenharia:   "bg-orange-100 text-orange-800",
    comercial:    "bg-pink-100 text-pink-800",
    financeiro:   "bg-amber-100 text-amber-800",
    almoxarifado: "bg-emerald-100 text-emerald-800",
    tecnico:      "bg-blue-100 text-blue-800",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        colors[role] ?? "bg-zinc-100 text-zinc-600"
      }`}
    >
      {ROLE_LABELS[role as keyof typeof ROLE_LABELS] ?? role}
    </span>
  );
}

// ─── Dialog: Criar Membro ─────────────────────────────────────────────────────

function CreateMemberDialog({
  open,
  onClose,
  availableRoles,
}: {
  open: boolean;
  onClose: () => void;
  availableRoles: readonly string[];
}) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<CreateMemberData>({
    resolver: zodResolver(createMemberSchema),
    defaultValues: {
      full_name: "",
      email:     "",
      password:  "",
      role:      "tecnico",
      phone:     "",
    },
  });

  // Regra 2: reset ao fechar
  useEffect(() => {
    if (!open) {
      form.reset();
      form.clearErrors();
    }
  }, [open, form]);

  function onSubmit(values: CreateMemberData) {
    startTransition(async () => {
      const result = await createTeamMember(values);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("Membro criado com sucesso!");
      onClose();
    });
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Novo Membro</DialogTitle>
          <DialogDescription>
            Preencha os dados para criar o acesso do membro à plataforma.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
          {/* Nome */}
          <div className="space-y-1.5">
            <Label htmlFor="full_name">Nome completo *</Label>
            <Controller
              control={form.control}
              name="full_name"
              render={({ field }) => (
                <input
                  {...field}
                  id="full_name"
                  placeholder="João da Silva"
                  className={`w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50 ${
                    form.formState.errors.full_name
                      ? "border-destructive focus:ring-destructive/50"
                      : "border-input"
                  }`}
                />
              )}
            />
            {form.formState.errors.full_name && (
              <p className="text-xs text-destructive">
                {form.formState.errors.full_name.message}
              </p>
            )}
          </div>

          {/* E-mail */}
          <div className="space-y-1.5">
            <Label htmlFor="email">E-mail *</Label>
            <Controller
              control={form.control}
              name="email"
              render={({ field }) => (
                <input
                  {...field}
                  id="email"
                  type="email"
                  placeholder="E-mail corporativo"
                  className={`w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50 ${
                    form.formState.errors.email
                      ? "border-destructive focus:ring-destructive/50"
                      : "border-input"
                  }`}
                />
              )}
            />
            {form.formState.errors.email && (
              <p className="text-xs text-destructive">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>

          {/* Senha temporária */}
          <div className="space-y-1.5">
            <Label htmlFor="password">Senha temporária *</Label>
            <Controller
              control={form.control}
              name="password"
              render={({ field }) => (
                <input
                  {...field}
                  id="password"
                  type="password"
                  placeholder="Mínimo 8 caracteres"
                  className={`w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50 ${
                    form.formState.errors.password
                      ? "border-destructive focus:ring-destructive/50"
                      : "border-input"
                  }`}
                />
              )}
            />
            {form.formState.errors.password && (
              <p className="text-xs text-destructive">
                {form.formState.errors.password.message}
              </p>
            )}
          </div>

          {/* Cargo */}
          <div className="space-y-1.5">
            <Label htmlFor="role">Cargo *</Label>
            <Controller
              control={form.control}
              name="role"
              render={({ field }) => (
                <select
                  {...field}
                  id="role"
                  className={`w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50 ${
                    form.formState.errors.role
                      ? "border-destructive focus:ring-destructive/50"
                      : "border-input"
                  }`}
                >
                  {TEAM_ROLES.filter((r) => availableRoles.includes(r)).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              )}
            />
          </div>

          {/* Telefone */}
          <div className="space-y-1.5">
            <Label htmlFor="phone">Telefone</Label>
            <Controller
              control={form.control}
              name="phone"
              render={({ field }) => (
                <input
                  {...field}
                  id="phone"
                  placeholder="(11) 9 9999-9999"
                  className="w-full rounded-md border border-input px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
                />
              )}
            />
          </div>

          <DialogFooter className="pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="rounded-md border border-input px-4 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {isPending && <Loader2 size={14} className="animate-spin" />}
              {isPending ? "Criando..." : "Criar Membro"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Dialog: Editar Membro ────────────────────────────────────────────────────

function EditMemberDialog({
  member,
  onClose,
  availableRoles,
}: {
  member: TeamMember | null;
  onClose: () => void;
  availableRoles: readonly string[];
}) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<UpdateMemberData>({
    resolver: zodResolver(updateMemberSchema),
    defaultValues: { full_name: "", role: "tecnico", phone: "" },
  });

  // Regra 2: injeta dados ao abrir, limpa ao fechar
  useEffect(() => {
    if (member) {
      form.reset({
        full_name: member.full_name,
        role:      member.role,
        phone:     member.phone ?? "",
      });
      form.clearErrors();
    } else {
      form.reset();
    }
  }, [member, form]);

  function onSubmit(values: UpdateMemberData) {
    if (!member) return;
    startTransition(async () => {
      const result = await updateTeamMember(member.id, values);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("Membro atualizado!");
      onClose();
    });
  }

  return (
    <Dialog open={!!member} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Membro</DialogTitle>
          <DialogDescription>Atualize nome, cargo e telefone.</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
          {/* Nome */}
          <div className="space-y-1.5">
            <Label htmlFor="edit_full_name">Nome completo *</Label>
            <Controller
              control={form.control}
              name="full_name"
              render={({ field }) => (
                <input
                  {...field}
                  id="edit_full_name"
                  className={`w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50 ${
                    form.formState.errors.full_name
                      ? "border-destructive focus:ring-destructive/50"
                      : "border-input"
                  }`}
                />
              )}
            />
            {form.formState.errors.full_name && (
              <p className="text-xs text-destructive">
                {form.formState.errors.full_name.message}
              </p>
            )}
          </div>

          {/* Cargo */}
          <div className="space-y-1.5">
            <Label htmlFor="edit_role">Cargo *</Label>
            <Controller
              control={form.control}
              name="role"
              render={({ field }) => (
                <select
                  {...field}
                  id="edit_role"
                  className="w-full rounded-md border border-input px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
                >
                  {TEAM_ROLES.filter((r) => availableRoles.includes(r)).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              )}
            />
          </div>

          {/* Telefone */}
          <div className="space-y-1.5">
            <Label htmlFor="edit_phone">Telefone</Label>
            <Controller
              control={form.control}
              name="phone"
              render={({ field }) => (
                <input
                  {...field}
                  id="edit_phone"
                  placeholder="(11) 9 9999-9999"
                  className="w-full rounded-md border border-input px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
                />
              )}
            />
          </div>

          <DialogFooter className="pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="rounded-md border border-input px-4 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {isPending && <Loader2 size={14} className="animate-spin" />}
              {isPending ? "Salvando..." : "Salvar"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Componente Principal ─────────────────────────────────────────────────────

const ROLE_ACCESS_CREATE: Record<string, readonly string[]> = {
  gestor:    TEAM_ROLES,
  engenharia: ["tecnico"] as const,
  admin:     TEAM_ROLES,
};

export function TeamTable({
  members,
  currentUserRole,
}: {
  members: TeamMember[];
  currentUserRole: string;
}) {
  const availableRoles = ROLE_ACCESS_CREATE[currentUserRole] ?? TEAM_ROLES;

  const [createOpen, setCreateOpen]               = useState(false);
  const [editMember, setEditMember]               = useState<TeamMember | null>(null);
  const [optimisticMembers, applyOptimistic]       = useOptimistic(members);
  const [, startTransition]                        = useTransition();

  function handleToggleStatus(member: TeamMember) {
    const newStatus = member.status === "ativo" ? "inativo" : "ativo";
    const label     = newStatus === "ativo" ? "ativado" : "desativado";

    startTransition(async () => {
      // Optimistic UI
      applyOptimistic((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, status: newStatus } : m))
      );

      const result = await toggleMemberStatus(member.id, member.status);
      if ("error" in result) {
        toast.error(result.error);
        // revalidatePath já reverte via server
      } else {
        toast.success(`Membro ${label} com sucesso.`);
      }
    });
  }

  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Membros da Equipe</h2>
          <p className="text-sm text-muted-foreground">
            {optimisticMembers.length} membro{optimisticMembers.length !== 1 ? "s" : ""} cadastrado{optimisticMembers.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90"
        >
          <UserPlus size={16} />
          Novo Membro
        </button>
      </div>

      {/* Tabela */}
      {optimisticMembers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16 text-center">
          <UserCog size={40} className="mb-3 text-muted-foreground/40" />
          <p className="font-medium text-muted-foreground">Nenhum membro cadastrado</p>
          <p className="mt-1 text-sm text-muted-foreground/70">
            Clique em "Novo Membro" para adicionar o primeiro.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/30">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Membro
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Cargo
                </th>
                <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground md:table-cell">
                  Contato
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {optimisticMembers.map((member) => (
                <tr
                  key={member.id}
                  className="transition-colors hover:bg-muted/30"
                >
                  {/* Nome + email */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {member.full_name
                          .split(" ")
                          .slice(0, 2)
                          .map((n) => n[0])
                          .join("")
                          .toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium leading-tight">{member.full_name}</p>
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Mail size={11} />
                          {member.email}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Cargo */}
                  <td className="px-4 py-3">
                    <RoleBadge role={member.role} />
                  </td>

                  {/* Contato */}
                  <td className="hidden px-4 py-3 md:table-cell">
                    {member.phone ? (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Phone size={11} />
                        {member.phone}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground/50">—</span>
                    )}
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3">
                    <StatusBadge status={member.status} />
                  </td>

                  {/* Ações */}
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setEditMember(member)}
                        title="Editar"
                        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <PencilLine size={15} />
                      </button>
                      <button
                        onClick={() => handleToggleStatus(member)}
                        title={member.status === "ativo" ? "Desativar" : "Ativar"}
                        className={`rounded-md p-1.5 transition-colors ${
                          member.status === "ativo"
                            ? "text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            : "text-muted-foreground hover:bg-green-50 hover:text-green-600"
                        }`}
                      >
                        {member.status === "ativo" ? (
                          <UserX size={15} />
                        ) : (
                          <UserCheck size={15} />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Dialogs — fora de loops (Regra 5) */}
      <CreateMemberDialog open={createOpen} onClose={() => setCreateOpen(false)} availableRoles={availableRoles} />
      <EditMemberDialog   member={editMember} onClose={() => setEditMember(null)} availableRoles={availableRoles} />
    </div>
  );
}
