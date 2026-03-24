"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  HardHat,
  Building2,
  Calendar,
  ChevronRight,
  Plus,
  Loader2,
  CheckCircle2,
  Circle,
  AlertCircle,
  Clock,
  ListChecks,
  Pencil,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  projectPhaseFormSchema,
  updateProjectDatesSchema,
  type ProjectPhaseFormData,
  type UpdateProjectDatesData,
  type Project,
  type ProjectPhase,
  type ProjectStatus,
  type PhaseStatus,
} from "@/modules/projects/schemas";
import {
  createProjectPhase,
  updateProjectDates,
} from "@/modules/projects/actions";
import PhaseDetailsSheet from "@/modules/projects/PhaseDetailsSheet";

// ─── Tipagem estendida com JOINs da query da página mãe ──────────────────────
export interface ProjectWithDetails extends Project {
  companies: { trading_name: string } | null;
  project_phases: ProjectPhase[];
}

// ─── Config de status de PROJETO ─────────────────────────────────────────────
const PROJECT_STATUS_CONFIG: Record<ProjectStatus, { label: string; className: string }> = {
  draft:     { label: "Rascunho",  className: "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300" },
  active:    { label: "Ativa",     className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-400" },
  on_hold:   { label: "Em Pausa",  className: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-400" },
  completed: { label: "Concluída", className: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-400" },
  canceled:  { label: "Cancelada", className: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-400" },
};

// ─── Config de status de FASE ─────────────────────────────────────────────────
export const PHASE_STATUS_CONFIG: Record<PhaseStatus, { label: string; icon: React.ElementType; className: string }> = {
  pending:     { label: "Pendente",     icon: Circle,       className: "text-gray-500" },
  in_progress: { label: "Em Andamento", icon: Clock,        className: "text-blue-500" },
  completed:   { label: "Concluída",    icon: CheckCircle2, className: "text-emerald-500" },
  blocked:     { label: "Impedida",     icon: AlertCircle,  className: "text-red-500" },
};

// ─── Utilitário de formatação de moeda ───────────────────────────────────────
export function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

// ─── Card de uma fase individual ─────────────────────────────────────────────
function PhaseCard({
  phase,
  index,
  onClick,
}: {
  phase: ProjectPhase;
  index: number;
  onClick: () => void;
}) {
  const cfg = PHASE_STATUS_CONFIG[phase.status];
  const Icon = cfg.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left flex items-start gap-4 rounded-lg border bg-card p-4 shadow-sm transition-all hover:bg-muted/30 hover:border-primary/30 hover:shadow-md cursor-pointer group/phase"
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground group-hover/phase:bg-primary/10">
        {index + 1}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-foreground">{phase.name}</span>
          <span className={`flex items-center gap-1 text-xs font-medium ${cfg.className}`}>
            <Icon className="h-3.5 w-3.5" />
            {cfg.label}
          </span>
        </div>

        {phase.description && (
          <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{phase.description}</p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-4">
          {(phase.start_date || phase.end_date) && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              {phase.start_date
                ? format(new Date(phase.start_date), "dd/MM/yyyy", { locale: ptBR })
                : "A definir"}{" → "}
              {phase.end_date
                ? format(new Date(phase.end_date), "dd/MM/yyyy", { locale: ptBR })
                : "A definir"}
            </span>
          )}
          {phase.estimated_cost !== null && phase.estimated_cost !== undefined && (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {formatCurrency(phase.estimated_cost)}
            </span>
          )}
        </div>
      </div>

      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 opacity-0 group-hover/phase:opacity-100 transition-opacity mt-1" />
    </button>
  );
}

// ─── Dialog de Edição de Datas do Projeto ─────────────────────────────────────
function EditProjectDatesDialog({
  projectId,
  currentStartDate,
  currentEndDate,
}: {
  projectId: string;
  currentStartDate: string | null;
  currentEndDate: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const form = useForm<UpdateProjectDatesData>({
    resolver: zodResolver(updateProjectDatesSchema),
    defaultValues: { start_date: currentStartDate ?? "", end_date: currentEndDate ?? "" },
  });

  // Regra 2: re-popula ao abrir, limpa ao fechar
  useEffect(() => {
    if (open) {
      form.reset({
        start_date: currentStartDate ?? "",
        end_date: currentEndDate ?? "",
      });
      form.clearErrors();
    }
  }, [open, currentStartDate, currentEndDate, form]);

  function onSubmit(data: UpdateProjectDatesData) {
    startTransition(async () => {
      const result = await updateProjectDates(projectId, data);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Datas da obra atualizadas!");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted">
        <Pencil className="h-3.5 w-3.5" />
        Editar Datas
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Datas da Obra</DialogTitle>
          <DialogDescription>
            Defina o prazo macro de início e conclusão previstas desta obra.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="proj-start-date">Início Previsto</Label>
              <Controller
                control={form.control}
                name="start_date"
                render={({ field }) => (
                  <Input {...field} id="proj-start-date" type="date" />
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="proj-end-date">Conclusão Prevista</Label>
              <Controller
                control={form.control}
                name="end_date"
                render={({ field }) => (
                  <Input {...field} id="proj-end-date" type="date" />
                )}
              />
            </div>
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={isPending}
              className="rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Salvando...</> : "Salvar Datas"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Dialog de Criação de Nova Fase ──────────────────────────────────────────
function NewPhaseDialog({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const form = useForm<ProjectPhaseFormData>({
    resolver: zodResolver(projectPhaseFormSchema),
    defaultValues: { name: "", description: "", start_date: "", end_date: "" },
  });

  // Regra 2: limpa o formulário ao fechar
  useEffect(() => {
    if (!open) {
      form.reset({ name: "", description: "", start_date: "", end_date: "" });
      form.clearErrors();
    }
  }, [open, form]);

  function onSubmit(data: ProjectPhaseFormData) {
    startTransition(async () => {
      const result = await createProjectPhase(projectId, data);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Fase criada com sucesso!");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 disabled:opacity-50">
        <Plus className="h-4 w-4" />
        Nova Fase
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova Fase da Obra</DialogTitle>
          <DialogDescription>
            Divida o escopo em etapas menores. As Ordens de Serviço serão vinculadas a cada fase.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="phase-name">
              Nome da Fase <span className="text-destructive">*</span>
            </Label>
            <Controller
              control={form.control}
              name="name"
              render={({ field }) => (
                <Input
                  {...field}
                  id="phase-name"
                  placeholder="Passagem de Fibra, Fusão, Ativação..."
                  aria-invalid={!!form.formState.errors.name}
                />
              )}
            />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phase-description">Descrição</Label>
            <Controller
              control={form.control}
              name="description"
              render={({ field }) => (
                <textarea
                  {...field}
                  id="phase-description"
                  rows={2}
                  placeholder="Descrição da fase"
                  className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 resize-none"
                />
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="phase-start">Início</Label>
              <Controller
                control={form.control}
                name="start_date"
                render={({ field }) => <Input {...field} id="phase-start" type="date" />}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phase-end">Conclusão</Label>
              <Controller
                control={form.control}
                name="end_date"
                render={({ field }) => <Input {...field} id="phase-end" type="date" />}
              />
            </div>
          </div>

          {/* Custo Estimado — Regra 1: z.number() + parseFloat manual */}
          <div className="space-y-1.5">
            <Label htmlFor="phase-cost">Custo Estimado (R$)</Label>
            <Controller
              control={form.control}
              name="estimated_cost"
              render={({ field }) => (
                <Input
                  id="phase-cost"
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

          <DialogFooter>
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={isPending}
              className="rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Salvando...</> : "Criar Fase"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Componente Principal ─────────────────────────────────────────────────────
export default function ProjectDetails({ project }: { project: ProjectWithDetails }) {
  const statusCfg = PROJECT_STATUS_CONFIG[project.status];

  // Estado do PhaseDetailsSheet — gerenciado no nível raiz (Regra 5)
  const [selectedPhase, setSelectedPhase] = useState<ProjectPhase | null>(null);

  // KPI: soma dos custos estimados das fases
  const totalEstimated = project.project_phases.reduce(
    (sum, p) => sum + (p.estimated_cost ?? 0),
    0
  );
  const hasAnyCost = project.project_phases.some((p) => p.estimated_cost !== null);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50 dark:bg-background/95">
      <div className="flex-1 space-y-6 p-4 lg:p-10">

        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link href="/obras" className="transition-colors hover:text-foreground">
            Obras
          </Link>
          <ChevronRight className="h-4 w-4" />
          <span className="font-medium text-foreground truncate max-w-[240px]">
            {project.name}
          </span>
        </nav>

        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <HardHat className="h-7 w-7 text-primary shrink-0" />
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                {project.name}
              </h1>
              <Badge variant="secondary" className={statusCfg.className}>
                {statusCfg.label}
              </Badge>
            </div>
            <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <Building2 className="h-4 w-4 shrink-0" />
              <span>{project.companies?.trading_name || "Cliente não informado"}</span>
            </div>
          </div>

          <div className="shrink-0">
            <EditProjectDatesDialog
              projectId={project.id}
              currentStartDate={project.start_date}
              currentEndDate={project.end_date}
            />
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
                Início Previsto
              </p>
              <p className="text-base font-semibold text-foreground">
                {project.start_date
                  ? format(new Date(project.start_date), "dd 'de' MMM, yyyy", { locale: ptBR })
                  : "A definir"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
                Conclusão Prevista
              </p>
              <p className="text-base font-semibold text-foreground">
                {project.end_date
                  ? format(new Date(project.end_date), "dd 'de' MMM, yyyy", { locale: ptBR })
                  : "A definir"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
                Fases Concluídas
              </p>
              <p className="text-base font-semibold text-foreground">
                {project.project_phases.filter((p) => p.status === "completed").length}
                <span className="text-muted-foreground font-normal text-sm">
                  {" "}/ {project.project_phases.length}
                </span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
                Orçamento Estimado
              </p>
              <p className="text-base font-semibold text-foreground">
                {hasAnyCost ? formatCurrency(totalEstimated) : "—"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Descrição */}
        {project.description && (
          <div className="rounded-lg border bg-card p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
              Escopo / Descrição
            </p>
            <p className="text-sm text-foreground leading-relaxed">{project.description}</p>
          </div>
        )}

        {/* Seção de Fases */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ListChecks className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-semibold text-foreground">Fases da Obra</h2>
              <span className="text-sm text-muted-foreground">
                ({project.project_phases.length})
              </span>
            </div>
            <NewPhaseDialog projectId={project.id} />
          </div>

          {project.project_phases.length === 0 ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center rounded-lg border border-dashed text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <ListChecks className="h-5 w-5 text-muted-foreground" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-foreground">
                Nenhuma fase cadastrada
              </h3>
              <p className="mt-1 text-sm text-muted-foreground max-w-[360px]">
                Divida a execução desta obra em fases e vincule Ordens de Serviço a cada uma.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {project.project_phases.map((phase, index) => (
                <PhaseCard
                  key={phase.id}
                  phase={phase}
                  index={index}
                  onClick={() => setSelectedPhase(phase)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* PhaseDetailsSheet: nível raiz, fora do loop de fases — Regra 5 */}
      <PhaseDetailsSheet
        phase={selectedPhase}
        projectId={project.id}
        companyId={project.company_id}
        open={selectedPhase !== null}
        onClose={() => setSelectedPhase(null)}
      />
    </div>
  );
}
