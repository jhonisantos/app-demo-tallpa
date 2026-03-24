"use client";

import { useEffect, useTransition } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  X,
  Loader2,
  Package,
  Clock,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ServiceOrdersList from "@/modules/fsm/ServiceOrdersList";

import {
  updateProjectPhaseSchema,
  PHASE_STATUSES,
  type UpdateProjectPhaseData,
  type ProjectPhase,
  type PhaseStatus,
} from "@/modules/projects/schemas";
import { updateProjectPhase } from "@/modules/projects/actions";
import { PHASE_STATUS_CONFIG, formatCurrency } from "@/modules/projects/ProjectDetails";

interface PhaseDetailsSheetProps {
  phase: ProjectPhase | null;
  projectId: string;
  companyId: string | null;
  open: boolean;
  onClose: () => void;
}

const PHASE_STATUS_LABELS: Record<PhaseStatus, string> = {
  pending:     "Pendente",
  in_progress: "Em Andamento",
  completed:   "Concluída",
  blocked:     "Impedida",
};

export default function PhaseDetailsSheet({
  phase,
  projectId,
  companyId,
  open,
  onClose,
}: PhaseDetailsSheetProps) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<UpdateProjectPhaseData>({
    resolver: zodResolver(updateProjectPhaseSchema),
    defaultValues: {
      name: "",
      description: "",
      start_date: "",
      end_date: "",
      status: "pending",
    },
  });

  // Regra 2: injeta dados frescos ao abrir nova fase, limpa ao fechar
  useEffect(() => {
    if (phase) {
      form.reset({
        name: phase.name,
        description: phase.description ?? "",
        start_date: phase.start_date ?? "",
        end_date: phase.end_date ?? "",
        estimated_cost: phase.estimated_cost ?? undefined,
        status: phase.status,
      });
      form.clearErrors();
    } else {
      form.reset();
    }
  }, [phase, form]);

  function onSubmit(data: UpdateProjectPhaseData) {
    if (!phase) return;
    startTransition(async () => {
      const result = await updateProjectPhase(phase.id, projectId, data);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Fase atualizada com sucesso!");
        onClose();
      }
    });
  }

  const statusCfg = phase ? PHASE_STATUS_CONFIG[phase.status] : null;
  const StatusIcon = statusCfg?.icon;

  return (
    <>
      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50"
          onClick={onClose}
        />
      )}

      {/* Sheet lateral */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col bg-background shadow-2xl transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* ── Header ── */}
        <div className="flex items-start justify-between border-b px-6 py-4">
          <div className="flex-1 min-w-0 pr-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">
              Detalhes da Fase
            </p>
            <h2 className="text-lg font-bold text-foreground truncate">
              {phase?.name || "—"}
            </h2>
            {statusCfg && StatusIcon && (
              <span className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${statusCfg.className}`}>
                <StatusIcon className="h-3.5 w-3.5" />
                {statusCfg.label}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Fechar"
          >
            <X size={20} />
          </button>
        </div>

        {/* ── Conteúdo scrollável ── */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

          {/* Formulário de edição */}
          <form id="phase-edit-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <fieldset className="space-y-4">
              <legend className="text-xs font-semibold uppercase tracking-widest text-muted-foreground pb-2 border-b w-full">
                Informações Gerais
              </legend>

              {/* Nome */}
              <div className="space-y-1.5">
                <Label htmlFor="sheet-phase-name">
                  Nome <span className="text-destructive">*</span>
                </Label>
                <Controller
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <Input
                      {...field}
                      id="sheet-phase-name"
                      placeholder="Nome da fase"
                      aria-invalid={!!form.formState.errors.name}
                    />
                  )}
                />
                {form.formState.errors.name && (
                  <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
                )}
              </div>

              {/* Status */}
              <div className="space-y-1.5">
                <Label htmlFor="sheet-phase-status">Status</Label>
                <Controller
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <select
                      {...field}
                      id="sheet-phase-status"
                      className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {PHASE_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {PHASE_STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  )}
                />
              </div>

              {/* Descrição */}
              <div className="space-y-1.5">
                <Label htmlFor="sheet-phase-desc">Descrição</Label>
                <Controller
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <textarea
                      {...field}
                      id="sheet-phase-desc"
                      rows={3}
                      placeholder="Descrição da fase"
                      className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 resize-none"
                    />
                  )}
                />
              </div>
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="text-xs font-semibold uppercase tracking-widest text-muted-foreground pb-2 border-b w-full">
                Prazo e Custo
              </legend>

              {/* Datas */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="sheet-phase-start">Início</Label>
                  <Controller
                    control={form.control}
                    name="start_date"
                    render={({ field }) => (
                      <Input {...field} id="sheet-phase-start" type="date" />
                    )}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sheet-phase-end">Conclusão</Label>
                  <Controller
                    control={form.control}
                    name="end_date"
                    render={({ field }) => (
                      <Input {...field} id="sheet-phase-end" type="date" />
                    )}
                  />
                </div>
              </div>

              {/* Custo Estimado — Regra 1: z.number() + parseFloat manual */}
              <div className="space-y-1.5">
                <Label htmlFor="sheet-phase-cost">Custo Estimado (R$)</Label>
                <Controller
                  control={form.control}
                  name="estimated_cost"
                  render={({ field }) => (
                    <Input
                      id="sheet-phase-cost"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0,00"
                      value={field.value ?? ""}
                      onChange={(e) =>
                        field.onChange(e.target.value === "" ? undefined : parseFloat(e.target.value))
                      }
                      onBlur={field.onBlur}
                      name={field.name}
                    />
                  )}
                />
                {form.formState.errors.estimated_cost && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.estimated_cost.message}
                  </p>
                )}
              </div>

              {/* Resumo de custo atual (leitura) */}
              {phase?.estimated_cost !== null && phase?.estimated_cost !== undefined && (
                <div className="rounded-lg bg-muted/40 px-4 py-3 text-sm">
                  <span className="text-muted-foreground">Custo atual registrado: </span>
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    {formatCurrency(phase.estimated_cost)}
                  </strong>
                </div>
              )}
            </fieldset>
          </form>

          {/* ── Placeholder: Materiais ── */}
          <div className="rounded-lg border border-dashed p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-foreground">Materiais</h3>
              </div>
              <Badge variant="secondary" className="text-xs">
                Em breve
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Nesta seção serão listados os materiais e insumos necessários para execução desta fase
              (integração com o Módulo de Estoque — Fase 6).
            </p>
          </div>

          {/* ── Ordens de Serviço (FSM — Fase 5) ── */}
          {phase && (
            <ServiceOrdersList
              phaseId={phase.id}
              projectId={projectId}
              companyId={companyId}
            />
          )}

          {/* ── Metadados ── */}
          {phase && (
            <div className="rounded-lg bg-muted/30 px-4 py-3 space-y-1 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Criado em{" "}
                {format(new Date(phase.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
              </div>
              {phase.updated_at !== phase.created_at && (
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Atualizado em{" "}
                  {format(new Date(phase.updated_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-end gap-3 border-t px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="phase-edit-form"
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : (
              "Salvar Fase"
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
