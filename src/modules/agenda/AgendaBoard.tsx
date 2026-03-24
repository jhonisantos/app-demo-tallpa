"use client";

import { useState, useEffect, useTransition, useRef } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import Link from "next/link";
import {
  GripVertical,
  CalendarClock,
  Users,
  Loader2,
  Plus,
  ExternalLink,
  HardHat,
  CheckCircle2,
  Trash2,
  Clock,
  XCircle,
  Check,
  Truck,
  Calendar,
  ArrowLeft,
  Filter,
  ChevronDown,
} from "lucide-react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { createClient } from "@/lib/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

import type {
  ServiceOrderAgenda,
  Technician,
  BlockReason,
  AgendaBlock,
  SchedulingStatus,
  TechCapacity,
} from "./schemas";
import {
  createAgendaBlockSchema,
  generateCapacitySchema,
  type CreateAgendaBlockData,
  type GenerateCapacityData,
} from "./schemas";
import {
  scheduleOrder,
  createAgendaBlock,
  deleteAgendaBlock,
  confirmScheduling,
  deleteAgendaServiceOrder,
  unscheduleOrder,
  rescheduleOrder,
  generateCapacities,
} from "./actions";

// ─── Constantes ───────────────────────────────────────────────────────────────

const MORNING_SLOTS   = [8, 9, 10, 11];
const AFTERNOON_SLOTS = [13, 14, 15, 16];

// ID droppável do bolsão de backlog — ao soltar aqui, a OS é desagendada
const BACKLOG_DROP_ID = "backlog";

const SCHEDULING_STATUS_CONFIG: Record<
  SchedulingStatus,
  { label: string; className: string }
> = {
  unconfirmed:     { label: "Não Confirmado", className: "bg-yellow-100 text-yellow-800" },
  confirmed:       { label: "Confirmado",     className: "bg-emerald-100 text-emerald-800" },
  refused_by_tech: { label: "Recusado",       className: "bg-red-100 text-red-800" },
};

const OS_STATUS_CONFIG: Record<
  "pending" | "in_progress" | "completed" | "cancelled",
  { label: string; className: string }
> = {
  pending:     { label: "Pendente",     className: "bg-yellow-100 text-yellow-800" },
  in_progress: { label: "Em Andamento", className: "bg-blue-100 text-blue-800" },
  completed:   { label: "Concluída",    className: "bg-emerald-100 text-emerald-800" },
  cancelled:   { label: "Cancelada",    className: "bg-gray-100 text-gray-600" },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatOsNumber(n: number) {
  return `OS-${String(n).padStart(3, "0")}`;
}

function formatHour(h: number) {
  return `${String(h).padStart(2, "0")}h`;
}

function todayStr() {
  return format(new Date(), "yyyy-MM-dd");
}

// ─── Status Icon helper ────────────────────────────────────────────────────────

function getOsStatusIcon(order: ServiceOrderAgenda) {
  const { status, scheduling_status } = order;
  if (scheduling_status === "refused_by_tech")
    return <XCircle className="h-3 w-3 shrink-0 text-red-500" />;
  if (status === "completed")
    return <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-700" />;
  if (status === "in_progress")
    return <Truck className="h-3 w-3 shrink-0 text-blue-500" />;
  if (scheduling_status === "confirmed" && status === "pending")
    return <Check className="h-3 w-3 shrink-0 text-emerald-500" />;
  if (scheduling_status === "unconfirmed")
    return <Clock className="h-3 w-3 shrink-0 text-yellow-500" />;
  return null;
}

// ─── BacklogCardView (visual puro — reutilizado no DragOverlay) ───────────────

function BacklogCardView({ order }: { order: ServiceOrderAgenda }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
          {formatOsNumber(order.os_number)}
        </span>
        <span className="truncate text-sm font-medium text-foreground">
          {order.title}
        </span>
      </div>
      {order.companies && (
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {order.companies.trading_name}
          {order.companies.city ? ` · ${order.companies.city}` : ""}
        </p>
      )}
    </>
  );
}

// ─── DraggableBacklogCard ─────────────────────────────────────────────────────

function DraggableBacklogCard({ order }: { order: ServiceOrderAgenda }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: order.id });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={transform ? { transform: CSS.Translate.toString(transform) } : undefined}
      className={`flex select-none items-start gap-2 rounded-lg border bg-card px-3 py-2.5 shadow-sm transition-all ${
        isDragging
          ? "cursor-grabbing opacity-40 shadow-none"
          : "cursor-grab hover:shadow-md"
      }`}
    >
      <GripVertical className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50" />
      <div className="min-w-0 flex-1">
        <BacklogCardView order={order} />
      </div>
    </div>
  );
}

// ─── OsCard (visual puro — reutilizado no DragOverlay) ───────────────────────

function OsCard({ order }: { order: ServiceOrderAgenda }) {
  const statusCfg = order.scheduling_status
    ? SCHEDULING_STATUS_CONFIG[order.scheduling_status]
    : null;

  return (
    <div className="group flex flex-col gap-1 rounded-md border border-primary/20 bg-primary/5 px-2 py-1.5">
      <div className="flex items-center justify-between gap-1">
        <span className="truncate text-[11px] font-semibold text-primary">
          {formatOsNumber(order.os_number)}
        </span>
        <div className="flex shrink-0 items-center gap-1">
          {getOsStatusIcon(order)}
          <ExternalLink className="h-3 w-3 text-muted-foreground/0 transition-colors group-hover:text-muted-foreground/50" />
        </div>
      </div>
      <span className="line-clamp-2 text-[11px] leading-tight text-foreground">
        {order.title}
      </span>
      {statusCfg && (
        <span
          className={`inline-flex max-w-fit items-center rounded-full px-1.5 py-0.5 text-[9px] font-medium ${statusCfg.className}`}
        >
          {statusCfg.label}
        </span>
      )}
    </div>
  );
}

// ─── DraggableOsCard ──────────────────────────────────────────────────────────

function DraggableOsCard({
  order,
  onClickDetail,
}: {
  order: ServiceOrderAgenda;
  onClickDetail: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: order.id });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onClickDetail}
      style={transform ? { transform: CSS.Translate.toString(transform) } : undefined}
      className={isDragging ? "opacity-40 cursor-grabbing" : "cursor-grab"}
    >
      <OsCard order={order} />
    </div>
  );
}

// ─── TechSlot ─────────────────────────────────────────────────────────────────

function TechSlot({
  slotId,
  order,
  block,
  onClickFree,
  onClickBlock,
  onClickOrder,
}: {
  slotId: string;
  order: ServiceOrderAgenda | null;
  block: AgendaBlock | null;
  onClickFree: () => void;
  onClickBlock: (blockId: string) => void;
  onClickOrder: (order: ServiceOrderAgenda) => void;
}) {
  const isFree = !order && !block;
  const { setNodeRef, isOver } = useDroppable({ id: slotId, disabled: !isFree });

  if (block) {
    const bgColor = block.block_reasons?.color ?? "#6b7280";
    return (
      <td
        className="min-w-[140px] cursor-pointer border px-2 py-1.5 align-top"
        onClick={() => onClickBlock(block.id)}
      >
        <div
          className="flex min-h-[80px] flex-col items-center justify-center rounded-md px-2 py-1 transition-opacity hover:opacity-70"
          style={{ backgroundColor: bgColor + "25", borderLeft: `3px solid ${bgColor}` }}
        >
          <span className="text-center text-[10px] font-medium leading-tight" style={{ color: bgColor }}>
            {block.block_reasons?.name ?? "Bloqueado"}
          </span>
          <span className="mt-1 text-center text-[9px] opacity-60" style={{ color: bgColor }}>
            Clique para remover
          </span>
        </div>
      </td>
    );
  }

  if (order) {
    return (
      <td className="min-w-[140px] border px-2 py-1.5 align-top">
        <DraggableOsCard order={order} onClickDetail={() => onClickOrder(order)} />
      </td>
    );
  }

  return (
    <td
      ref={setNodeRef}
      onClick={onClickFree}
      className={`min-w-[140px] cursor-pointer border px-2 py-1.5 align-top transition-colors ${
        isOver
          ? "border-primary bg-primary/10 ring-2 ring-inset ring-primary"
          : "hover:bg-muted/40"
      }`}
    >
      <div className="flex min-h-[80px] items-center justify-center">
        <Plus className="h-4 w-4 text-muted-foreground/30" />
      </div>
    </td>
  );
}

// ─── DroppableBacklogArea ─────────────────────────────────────────────────────

function DroppableBacklogArea({ children }: { children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: BACKLOG_DROP_ID });
  return (
    <div
      ref={setNodeRef}
      className={`flex-1 space-y-2 overflow-y-auto px-3 py-3 transition-colors ${
        isOver ? "rounded-lg bg-primary/5 ring-2 ring-inset ring-primary/40" : ""
      }`}
    >
      {children}
    </div>
  );
}

// ─── TechMultiSelect ──────────────────────────────────────────────────────────
// Dropdown com checkboxes para seleção múltipla de técnicos.

function TechMultiSelect({
  technicians,
  selected,
  onChange,
}: {
  technicians: Technician[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Fecha ao clicar fora
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggle(id: string) {
    onChange(
      selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]
    );
  }

  const label =
    selected.length === 0
      ? "Todos os técnicos"
      : selected.length === 1
      ? technicians.find((t) => t.id === selected[0])?.full_name ?? "1 técnico"
      : `${selected.length} técnicos`;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded-lg border border-input bg-background px-3 py-1.5 text-sm transition-colors hover:bg-muted"
      >
        <Users className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="max-w-[180px] truncate">{label}</span>
        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-64 rounded-xl border bg-background shadow-lg">
          <div className="border-b px-3 py-2">
            <button
              type="button"
              className="text-xs text-primary hover:underline"
              onClick={() => onChange([])}
            >
              Limpar seleção
            </button>
          </div>
          <ul className="max-h-60 overflow-y-auto p-1">
            {technicians.map((tech) => (
              <li key={tech.id}>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-muted">
                  <input
                    type="checkbox"
                    checked={selected.includes(tech.id)}
                    onChange={() => toggle(tech.id)}
                    className="h-4 w-4 rounded border-input accent-primary"
                  />
                  <span className="text-sm">{tech.full_name}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ─── AgendaBlockDialog ────────────────────────────────────────────────────────
// Montado no nível do AgendaBoard — fora de loops (Regra 5)

function AgendaBlockDialog({
  open,
  onOpenChange,
  slot,
  blockReasons,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  slot: { techId: string; dateStr: string; hour: number } | null;
  blockReasons: BlockReason[];
  onSuccess: (block: AgendaBlock) => void;
}) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<CreateAgendaBlockData>({
    resolver: zodResolver(createAgendaBlockSchema),
    defaultValues: {
      technician_id: "",
      reason_id:     "",
      block_date:    "",
      start_time:    "",
      end_time:      "",
      notes:         "",
    },
  });

  // Regra 2: injeta dados ao abrir, limpa ao fechar
  useEffect(() => {
    if (open && slot) {
      form.reset({
        technician_id: slot.techId,
        reason_id:     "",
        block_date:    slot.dateStr,
        start_time:    `${String(slot.hour).padStart(2, "0")}:00`,
        end_time:      `${String(slot.hour + 1).padStart(2, "0")}:00`,
        notes:         "",
      });
      form.clearErrors();
    } else if (!open) {
      form.reset();
      form.clearErrors();
    }
  }, [open, slot, form]);

  function onSubmit(data: CreateAgendaBlockData) {
    startTransition(async () => {
      const result = await createAgendaBlock(data);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("Horário bloqueado!");
      const reason = blockReasons.find((r) => r.id === data.reason_id) ?? null;
      const optimisticBlock: AgendaBlock = {
        id:            result.id,
        technician_id: data.technician_id,
        reason_id:     data.reason_id,
        block_date:    data.block_date,
        start_time:    data.start_time,
        end_time:      data.end_time,
        notes:         data.notes ?? null,
        created_at:    new Date().toISOString(),
        block_reasons: reason,
      };
      onSuccess(optimisticBlock);
      onOpenChange(false);
    });
  }

  const hourLabel = slot
    ? `${formatHour(slot.hour)} – ${formatHour(slot.hour + 1)}`
    : "";
  const dateLabel = slot
    ? format(parseISO(slot.dateStr), "dd/MM/yyyy")
    : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Bloquear Horário</DialogTitle>
          <DialogDescription>
            {dateLabel} · {hourLabel}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Motivo */}
          <div className="space-y-1.5">
            <Label>
              Motivo <span className="text-destructive">*</span>
            </Label>
            <Controller
              control={form.control}
              name="reason_id"
              render={({ field }) => (
                <select
                  {...field}
                  className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  aria-invalid={!!form.formState.errors.reason_id}
                >
                  <option value="">Selecione o motivo...</option>
                  {blockReasons.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              )}
            />
            {form.formState.errors.reason_id && (
              <p className="text-xs text-destructive">
                {form.formState.errors.reason_id.message}
              </p>
            )}
          </div>

          {/* Observações */}
          <div className="space-y-1.5">
            <Label>Observações</Label>
            <Controller
              control={form.control}
              name="notes"
              render={({ field }) => (
                <textarea
                  {...field}
                  rows={2}
                  placeholder="Ex: Atestado médico, reunião de equipe..."
                  className="w-full resize-none rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              )}
            />
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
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
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                "Bloquear"
              )}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── OsDetailDialog ───────────────────────────────────────────────────────────
// Montado no nível do AgendaBoard — fora de loops (Regra 5)

function OsDetailDialog({
  open,
  order,
  onOpenChange,
  onConfirmed,
  onDeleted,
  onRescheduled,
}: {
  open: boolean;
  order: ServiceOrderAgenda | null;
  onOpenChange: (v: boolean) => void;
  onConfirmed: (osId: string) => void;
  onDeleted: (osId: string) => void;
  onRescheduled: (osId: string, newScheduledAt: string, newScheduledEnd: string) => void;
}) {
  const [isPendingConfirm, startConfirmTransition]       = useTransition();
  const [isPendingDelete, startDeleteTransition]         = useTransition();
  const [isPendingReschedule, startRescheduleTransition] = useTransition();

  const [isRescheduling, setIsRescheduling] = useState(false);
  const [newDateStr, setNewDateStr]         = useState("");

  useEffect(() => {
    if (!open) {
      setIsRescheduling(false);
      setNewDateStr("");
    }
  }, [open]);

  if (!order) return null;

  const osCfg      = OS_STATUS_CONFIG[order.status];
  const schedCfg   = order.scheduling_status
    ? SCHEDULING_STATUS_CONFIG[order.scheduling_status]
    : null;
  const canConfirm = order.scheduling_status === "unconfirmed";

  function handleConfirm() {
    startConfirmTransition(async () => {
      const result = await confirmScheduling(order!.id);
      if ("error" in result) {
        toast.error(result.error);
      } else {
        toast.success("Agendamento confirmado!");
        onConfirmed(order!.id);
        onOpenChange(false);
      }
    });
  }

  function handleDelete() {
    if (!window.confirm(`Excluir permanentemente a ${formatOsNumber(order!.os_number)}?`)) return;
    startDeleteTransition(async () => {
      const result = await deleteAgendaServiceOrder(order!.id);
      if ("error" in result) {
        toast.error(result.error);
      } else {
        toast.success("OS excluída.");
        onDeleted(order!.id);
        onOpenChange(false);
      }
    });
  }

  function handleStartReschedule() {
    const currentDate = order!.scheduled_at
      ? order!.scheduled_at.slice(0, 10)
      : format(new Date(), "yyyy-MM-dd");
    setNewDateStr(currentDate);
    setIsRescheduling(true);
  }

  function handleConfirmReschedule() {
    if (!newDateStr || !order) return;
    const existingHour = order.scheduled_at
      ? parseInt(order.scheduled_at.slice(11, 13), 10)
      : 8;
    const [year, month, day] = newDateStr.split("-").map(Number);
    const startDate = new Date(year, month - 1, day, existingHour, 0, 0, 0);
    const endDate   = new Date(year, month - 1, day, existingHour + 1, 0, 0, 0);
    // REGRA TIMEZONE: format() date-fns — NUNCA toISOString()
    const newScheduledAt  = format(startDate, "yyyy-MM-dd'T'HH:mm:ss");
    const newScheduledEnd = format(endDate,   "yyyy-MM-dd'T'HH:mm:ss");

    startRescheduleTransition(async () => {
      const result = await rescheduleOrder(order!.id, newScheduledAt, newScheduledEnd);
      if ("error" in result) {
        toast.error(result.error);
      } else {
        toast.success("OS reagendada com sucesso!");
        onRescheduled(order!.id, newScheduledAt, newScheduledEnd);
        onOpenChange(false);
      }
    });
  }

  const scheduledLabel = order.scheduled_at
    ? format(new Date(order.scheduled_at), "dd/MM/yyyy 'às' HH'h'", { locale: ptBR })
    : null;

  const anyPending = isPendingConfirm || isPendingDelete || isPendingReschedule;

  if (isRescheduling) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              Reagendar {formatOsNumber(order.os_number)}
            </DialogTitle>
            <DialogDescription>
              Selecione a nova data. O horário e o técnico serão mantidos.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <Label className="mb-1.5 block text-sm font-medium">Nova Data</Label>
            <input
              type="date"
              value={newDateStr}
              onChange={(e) => setNewDateStr(e.target.value)}
              className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            {scheduledLabel && (
              <p className="mt-2 text-xs text-muted-foreground">
                Agendamento atual: {scheduledLabel}
              </p>
            )}
          </div>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setIsRescheduling(false)}
              disabled={isPendingReschedule}
              className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar
            </button>
            <button
              type="button"
              onClick={handleConfirmReschedule}
              disabled={!newDateStr || isPendingReschedule}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {isPendingReschedule ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Calendar className="h-4 w-4" />
              )}
              Confirmar Data
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
              {formatOsNumber(order.os_number)}
            </span>
            <span className="truncate">{order.title}</span>
          </DialogTitle>
          <DialogDescription>Detalhes da Ordem de Serviço agendada</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div className="flex flex-wrap gap-2">
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${osCfg.className}`}>
              {osCfg.label}
            </span>
            {schedCfg && (
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${schedCfg.className}`}>
                {schedCfg.label}
              </span>
            )}
          </div>

          {order.description && (
            <p className="text-sm text-muted-foreground">{order.description}</p>
          )}

          {scheduledLabel && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <CalendarClock className="h-4 w-4 shrink-0" />
              <span>{scheduledLabel}</span>
            </div>
          )}

          <Link
            href={`/obras/${order.project_id}`}
            onClick={() => onOpenChange(false)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors hover:bg-muted"
          >
            <HardHat className="h-4 w-4" />
            Ver Obra
          </Link>
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={handleDelete}
            disabled={anyPending}
            className="inline-flex items-center gap-2 rounded-lg border border-destructive/30 px-4 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
          >
            {isPendingDelete ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            Excluir OS
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={anyPending}
              className="rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
            >
              Fechar
            </button>
            <button
              type="button"
              onClick={handleStartReschedule}
              disabled={anyPending}
              className="inline-flex items-center gap-2 rounded-lg border border-primary/30 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10 disabled:opacity-50"
            >
              <Calendar className="h-4 w-4" />
              Reagendar
            </button>
            {canConfirm && (
              <button
                type="button"
                onClick={handleConfirm}
                disabled={anyPending}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {isPendingConfirm ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Confirmar
              </button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── GenerateCapacityDialog ───────────────────────────────────────────────────
// Montado no nível do AgendaBoard — fora de loops (Regra 5)

function GenerateCapacityDialog({
  open,
  onOpenChange,
  technicians,
  onGenerated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  technicians: Technician[];
  onGenerated: (dateFrom: string, dateTo: string, techIds: string[]) => void;
}) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<GenerateCapacityData>({
    resolver: zodResolver(generateCapacitySchema),
    defaultValues: {
      technicianIds: [],
      dateFrom: todayStr(),
      dateTo:   todayStr(),
    },
  });

  // Regra 2: reset ao fechar
  useEffect(() => {
    if (!open) {
      form.reset({ technicianIds: [], dateFrom: todayStr(), dateTo: todayStr() });
      form.clearErrors();
    }
  }, [open, form]);

  function toggleTech(id: string, current: string[]) {
    return current.includes(id)
      ? current.filter((t) => t !== id)
      : [...current, id];
  }

  function onSubmit(data: GenerateCapacityData) {
    startTransition(async () => {
      const result = await generateCapacities(data);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(`${result.count} linha(s) de capacidade gerada(s)!`);
      onGenerated(data.dateFrom, data.dateTo, data.technicianIds);
      onOpenChange(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-primary" />
            Gerar Capacidade
          </DialogTitle>
          <DialogDescription>
            Selecione os técnicos e o período para criar linhas de escala na malha.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          {/* Técnicos */}
          <div className="space-y-2">
            <Label>
              Técnicos <span className="text-destructive">*</span>
            </Label>
            <Controller
              control={form.control}
              name="technicianIds"
              render={({ field }) => (
                <div className="max-h-48 overflow-y-auto rounded-lg border p-2 space-y-1">
                  {technicians.map((tech) => (
                    <label
                      key={tech.id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-muted"
                    >
                      <input
                        type="checkbox"
                        checked={field.value.includes(tech.id)}
                        onChange={() => field.onChange(toggleTech(tech.id, field.value))}
                        className="h-4 w-4 rounded border-input accent-primary"
                      />
                      <span className="text-sm">{tech.full_name}</span>
                    </label>
                  ))}
                  {technicians.length === 0 && (
                    <p className="py-3 text-center text-xs text-muted-foreground">
                      Nenhum técnico ativo encontrado.
                    </p>
                  )}
                </div>
              )}
            />
            {form.formState.errors.technicianIds && (
              <p className="text-xs text-destructive">
                {form.formState.errors.technicianIds.message}
              </p>
            )}
          </div>

          {/* Range de datas */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>De</Label>
              <Controller
                control={form.control}
                name="dateFrom"
                render={({ field }) => (
                  <input
                    {...field}
                    type="date"
                    className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    aria-invalid={!!form.formState.errors.dateFrom}
                  />
                )}
              />
              {form.formState.errors.dateFrom && (
                <p className="text-xs text-destructive">{form.formState.errors.dateFrom.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Até</Label>
              <Controller
                control={form.control}
                name="dateTo"
                render={({ field }) => (
                  <input
                    {...field}
                    type="date"
                    className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    aria-invalid={!!form.formState.errors.dateTo}
                  />
                )}
              />
              {form.formState.errors.dateTo && (
                <p className="text-xs text-destructive">{form.formState.errors.dateTo.message}</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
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
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Gerando...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Gerar Linhas
                </>
              )}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── AgendaBoard ──────────────────────────────────────────────────────────────

interface AgendaBoardProps {
  backlog: ServiceOrderAgenda[];
  technicians: Technician[];
  blockReasons: BlockReason[];
}

export default function AgendaBoard({
  backlog,
  technicians,
  blockReasons,
}: AgendaBoardProps) {
  const today = todayStr();

  // ── Filtros (valores aplicados — disparam fetch) ──
  const [filterDateFrom, setFilterDateFrom] = useState(today);
  const [filterDateTo,   setFilterDateTo]   = useState(today);
  const [filterTechIds,  setFilterTechIds]  = useState<string[]>([]);

  // ── Valores pendentes dos inputs (aplicados ao clicar "Filtrar") ──
  const [pendingFrom,     setPendingFrom]     = useState(today);
  const [pendingTo,       setPendingTo]       = useState(today);
  const [pendingTechIds,  setPendingTechIds]  = useState<string[]>([]);

  // ── Capacidades geradas (linhas da malha) ──
  const [capacities,    setCapacities]    = useState<TechCapacity[]>([]);
  const capacitiesRef = useRef<TechCapacity[]>([]);
  useEffect(() => { capacitiesRef.current = capacities; }, [capacities]);

  // ── Estado do Grid ──
  const [backlogOrders,    setBacklogOrders]    = useState<ServiceOrderAgenda[]>(backlog);
  const [scheduledOrders,  setScheduledOrders]  = useState<ServiceOrderAgenda[]>([]);
  const [agendaBlocks,     setAgendaBlocks]     = useState<AgendaBlock[]>([]);
  const [isLoadingCaps,    setIsLoadingCaps]    = useState(false);
  const [isLoadingGrid,    setIsLoadingGrid]    = useState(false);

  // ── DnD ──
  const [activeOrder, setActiveOrder] = useState<ServiceOrderAgenda | null>(null);
  const [, startTransition]           = useTransition();

  // ── Dialog de Bloqueio ──
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [blockingSlot, setBlockingSlot]       = useState<{ techId: string; dateStr: string; hour: number } | null>(null);

  // ── Dialog de Detalhes da OS ──
  const [osDetailOpen, setOsDetailOpen] = useState(false);
  const [selectedOs,   setSelectedOs]   = useState<ServiceOrderAgenda | null>(null);

  // ── Dialog de Gerar Capacidade ──
  const [generateCapacityOpen, setGenerateCapacityOpen] = useState(false);

  // ── Fetch de capacidades ao mudar filtros ──
  useEffect(() => {
    fetchCapacities();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterDateFrom, filterDateTo, filterTechIds]);

  // ── Fetch do grid ao mudar capacidades ──
  useEffect(() => {
    fetchGridData(capacities);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capacities]);

  // ── Realtime: merge granular ao receber UPDATE em service_orders ──
  // Usa payload.new para atualizar diretamente o item no estado local,
  // preservando o JOIN companies (não presente no payload do Realtime).
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("agenda-service-orders-realtime")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "service_orders" },
        (payload) => {
          const updated = payload.new as Partial<ServiceOrderAgenda>;
          if (!updated.id) return;

          const merge = (prev: ServiceOrderAgenda[]) =>
            prev.map((o) =>
              o.id === updated.id
                ? { ...o, ...updated, companies: o.companies } // preserva JOIN
                : o
            );

          setScheduledOrders(merge);
          setBacklogOrders(merge);
        }
      )
      .subscribe();

    return () => { channel.unsubscribe(); };
  }, []);

  async function fetchCapacities(overrideDateFrom?: string, overrideDateTo?: string, overrideTechIds?: string[]) {
    setIsLoadingCaps(true);
    const supabase = createClient();

    const dateFrom = overrideDateFrom ?? filterDateFrom;
    const dateTo   = overrideDateTo   ?? filterDateTo;
    const techIds  = overrideTechIds  ?? filterTechIds;

    // Sem join — tech_capacities.technician_id aponta para auth.users(id), não profiles(id).
    // O nome é resolvido localmente via a prop `technicians`.
    let query = supabase
      .from("tech_capacities")
      .select("id, technician_id, work_date")
      .gte("work_date", dateFrom)
      .lte("work_date", dateTo)
      .order("work_date", { ascending: true });

    if (techIds.length > 0) {
      query = query.in("technician_id", techIds);
    }

    const { data, error } = await query;
    if (error) {
      console.error("[fetchCapacities] Erro:", error);
      toast.error("Erro ao carregar capacidades: " + error.message);
      setCapacities([]);
    } else {
      console.log("[fetchCapacities] Rows retornadas:", data?.length ?? 0, "| filtro:", dateFrom, "→", dateTo);
      setCapacities(
        (data ?? []).map((c: any) => ({
          id:              c.id,
          technician_id:   c.technician_id,
          work_date:       c.work_date,
          technician_name: technicians.find((t) => t.id === c.technician_id)?.full_name ?? "Técnico",
        }))
      );
    }
    setIsLoadingCaps(false);
  }

  async function fetchGridData(caps: TechCapacity[], silent = false) {
    if (caps.length === 0) {
      setScheduledOrders([]);
      setAgendaBlocks([]);
      return;
    }

    if (!silent) setIsLoadingGrid(true);
    const supabase = createClient();

    const techIds  = [...new Set(caps.map((c) => c.technician_id))];
    const dates    = [...new Set(caps.map((c) => c.work_date))].sort();
    const minDate  = dates[0];
    const maxDate  = dates[dates.length - 1];

    const [ordersRes, blocksRes] = await Promise.all([
      supabase
        .from("service_orders")
        .select("*, companies(trading_name, city)")
        .not("scheduled_at", "is", null)
        .in("assigned_to", techIds)
        .gte("scheduled_at", `${minDate}T00:00:00`)
        .lte("scheduled_at", `${maxDate}T23:59:59`),
      supabase
        .from("agenda_blocks")
        .select("*, block_reasons(id, name, color)")
        .in("technician_id", techIds)
        .gte("block_date", minDate)
        .lte("block_date", maxDate),
    ]);

    if (!ordersRes.error && ordersRes.data)
      setScheduledOrders(ordersRes.data as unknown as ServiceOrderAgenda[]);
    if (!blocksRes.error && blocksRes.data)
      setAgendaBlocks(blocksRes.data as unknown as AgendaBlock[]);

    if (!silent) setIsLoadingGrid(false);
  }

  // ── Helpers de lookup ──
  function getSlotOrder(techId: string, dateStr: string, hour: number): ServiceOrderAgenda | null {
    const hourPad = String(hour).padStart(2, "0");
    return (
      scheduledOrders.find(
        (o) =>
          o.assigned_to === techId &&
          o.scheduled_at?.startsWith(`${dateStr}T${hourPad}`)
      ) ?? null
    );
  }

  function getSlotBlock(techId: string, dateStr: string, hour: number): AgendaBlock | null {
    return (
      agendaBlocks.find(
        (b) =>
          b.technician_id === techId &&
          b.block_date === dateStr &&
          parseInt(b.start_time) <= hour &&
          parseInt(b.end_time)   >  hour
      ) ?? null
    );
  }

  // ── DnD Sensors ──
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragStart({ active }: DragStartEvent) {
    const id = active.id as string;
    setActiveOrder(
      backlogOrders.find((o) => o.id === id) ??
      scheduledOrders.find((o) => o.id === id) ??
      null
    );
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveOrder(null);
    if (!over) return;

    const id = active.id as string;

    // ── Drop no Backlog → desagendar OS ──────────────────────────────────────
    if (over.id === BACKLOG_DROP_ID) {
      const fromSlot = scheduledOrders.find((o) => o.id === id) ?? null;
      if (!fromSlot) return;

      const prevScheduled = [...scheduledOrders];
      const unscheduled: ServiceOrderAgenda = {
        ...fromSlot,
        assigned_to:       null,
        scheduled_at:      null,
        scheduled_end:     null,
        scheduling_status: null,
      };

      setScheduledOrders((prev) => prev.filter((o) => o.id !== id));
      setBacklogOrders((prev) => [...prev, unscheduled]);

      startTransition(async () => {
        const result = await unscheduleOrder(fromSlot.id);
        if ("error" in result) {
          toast.error(result.error);
          setScheduledOrders(prevScheduled);
          setBacklogOrders((prev) => prev.filter((o) => o.id !== id));
        } else {
          toast.success("Agendamento removido — OS de volta ao backlog.");
        }
      });
      return;
    }

    // ── Drop em slot da malha → agendar / reagendar slot ─────────────────────
    const parts   = (over.id as string).split("::");
    const techId  = parts[0];
    const dateStr = parts[1]; // extraído do slot ID
    const hour    = parseInt(parts[2], 10);
    if (!techId || !dateStr || isNaN(hour)) return;

    const fromBacklog = backlogOrders.find((o) => o.id === id) ?? null;
    const fromSlot    = fromBacklog ? null : (scheduledOrders.find((o) => o.id === id) ?? null);
    const order       = fromBacklog ?? fromSlot;
    if (!order) return;

    // REGRA TIMEZONE: date de local via construtor explícito + format() — NUNCA toISOString()
    const [year, month, day] = dateStr.split("-").map(Number);
    const startBase    = new Date(year, month - 1, day, hour, 0, 0, 0);
    const endBase      = new Date(year, month - 1, day, hour + 1, 0, 0, 0);
    const scheduledAt  = format(startBase, "yyyy-MM-dd'T'HH:mm:ss");
    const scheduledEnd = format(endBase,   "yyyy-MM-dd'T'HH:mm:ss");

    const updatedOrder: ServiceOrderAgenda = {
      ...order,
      assigned_to:       techId,
      scheduled_at:      scheduledAt,
      scheduled_end:     scheduledEnd,
      scheduling_status: "unconfirmed" as SchedulingStatus,
    };

    if (fromBacklog) {
      setBacklogOrders((prev) => prev.filter((o) => o.id !== id));
      setScheduledOrders((prev) => [...prev, updatedOrder]);
    } else {
      setScheduledOrders((prev) => [
        ...prev.filter((o) => o.id !== id),
        updatedOrder,
      ]);
    }

    startTransition(async () => {
      const result = await scheduleOrder({
        os_id:         order.id,
        technician_id: techId,
        scheduled_at:  scheduledAt,
        scheduled_end: scheduledEnd,
      });
      if ("error" in result) {
        toast.error(result.error);
        if (fromBacklog) {
          setBacklogOrders((prev) => [...prev, order]);
          setScheduledOrders((prev) => prev.filter((o) => o.id !== id));
        } else {
          setScheduledOrders((prev) => [
            ...prev.filter((o) => o.id !== id),
            order,
          ]);
        }
      }
    });
  }

  function handleSlotClick(techId: string, dateStr: string, hour: number) {
    setBlockingSlot({ techId, dateStr, hour });
    setBlockDialogOpen(true);
  }

  function handleOpenOsDetail(order: ServiceOrderAgenda) {
    setSelectedOs(order);
    setOsDetailOpen(true);
  }

  function handleOsConfirmed(osId: string) {
    setScheduledOrders((prev) =>
      prev.map((o) =>
        o.id === osId ? { ...o, scheduling_status: "confirmed" as SchedulingStatus } : o
      )
    );
  }

  function handleOsDeleted(osId: string) {
    setScheduledOrders((prev) => prev.filter((o) => o.id !== osId));
  }

  function handleOsRescheduled(
    osId: string,
    newScheduledAt: string,
    newScheduledEnd: string
  ) {
    const newDay = newScheduledAt.slice(0, 10);
    const os = scheduledOrders.find((o) => o.id === osId);
    if (!os) return;

    // Verifica se o novo dia está dentro das capacidades visíveis
    const isInCurrentView = capacities.some(
      (c) => c.technician_id === os.assigned_to && c.work_date === newDay
    );

    if (isInCurrentView) {
      setScheduledOrders((prev) =>
        prev.map((o) =>
          o.id === osId
            ? { ...o, scheduled_at: newScheduledAt, scheduled_end: newScheduledEnd, scheduling_status: "unconfirmed" as SchedulingStatus }
            : o
        )
      );
    } else {
      // Data fora da view atual — remove (aparecerá ao filtrar o novo período)
      setScheduledOrders((prev) => prev.filter((o) => o.id !== osId));
    }
  }

  function handleDeleteBlock(blockId: string) {
    if (!window.confirm("Remover este bloqueio e liberar o horário?")) return;
    const prevBlocks = agendaBlocks;
    setAgendaBlocks((prev) => prev.filter((b) => b.id !== blockId));
    startTransition(async () => {
      const result = await deleteAgendaBlock(blockId);
      if ("error" in result) {
        toast.error(result.error);
        setAgendaBlocks(prevBlocks);
      } else {
        toast.success("Bloqueio removido!");
      }
    });
  }

  function handleApplyFilter() {
    setFilterDateFrom(pendingFrom);
    setFilterDateTo(pendingTo);
    setFilterTechIds(pendingTechIds);
  }

  const isLoading = isLoadingCaps || isLoadingGrid;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex h-full flex-col">
        {/* ── Barra de Filtros Avançados ── */}
        <div className="flex flex-wrap items-center gap-3 border-b bg-muted/20 px-4 py-3">
          <Filter className="h-4 w-4 shrink-0 text-muted-foreground" />

          {/* Range de datas */}
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={pendingFrom}
              onChange={(e) => setPendingFrom(e.target.value)}
              className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <span className="text-sm text-muted-foreground">→</span>
            <input
              type="date"
              value={pendingTo}
              onChange={(e) => setPendingTo(e.target.value)}
              className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>

          {/* Multi-select de técnicos */}
          <TechMultiSelect
            technicians={technicians}
            selected={pendingTechIds}
            onChange={setPendingTechIds}
          />

          {/* Botão Filtrar */}
          <button
            onClick={handleApplyFilter}
            className="rounded-lg bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Filtrar
          </button>

          {/* Spacer */}
          <div className="ml-auto" />

          {/* Botão Gerar Capacidade */}
          <button
            onClick={() => setGenerateCapacityOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-primary/40 px-4 py-1.5 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
          >
            <Plus className="h-4 w-4" />
            Gerar Capacidade
          </button>
        </div>

        {/* ── Layout de duas colunas ── */}
        <div className="flex flex-1 overflow-hidden">
          {/* Aside — Bolsão de OSs */}
          <aside className="flex w-80 shrink-0 flex-col border-r">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h2 className="text-sm font-semibold text-foreground">Backlog de OS</h2>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {backlogOrders.length}
              </span>
            </div>

            <DroppableBacklogArea>
              {backlogOrders.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <CalendarClock className="h-8 w-8 text-muted-foreground/40" />
                  <p className="text-sm text-muted-foreground">Nenhuma OS no backlog.</p>
                  <p className="text-xs text-muted-foreground">
                    Todas as OSs pendentes já foram agendadas.
                  </p>
                </div>
              ) : (
                backlogOrders.map((order) => (
                  <DraggableBacklogCard key={order.id} order={order} />
                ))
              )}
            </DroppableBacklogArea>
          </aside>

          {/* Main — Malha de Horários */}
          {/* NOTA Regra 4: overflow está aqui; DragOverlay fica FORA deste elemento */}
          <main className="flex flex-1 flex-col overflow-hidden">
            <div className="relative flex-1 overflow-auto">
              {isLoading && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              )}

              {!isLoading && capacities.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center">
                  <Users className="h-12 w-12 text-muted-foreground/30" />
                  <p className="text-sm font-medium text-muted-foreground">
                    Nenhuma capacidade cadastrada para o período.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Clique em{" "}
                    <span className="font-semibold text-primary">"Gerar Capacidade"</span>{" "}
                    para criar linhas de escala na malha.
                  </p>
                </div>
              ) : (
                <>
<table className="w-full border-collapse text-sm">
                  <thead className="sticky top-0 z-[5] bg-background">
                    <tr>
                      <th className="sticky left-0 z-[6] min-w-[180px] border bg-background px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Técnico / Data
                      </th>
                      {MORNING_SLOTS.map((h) => (
                        <th
                          key={h}
                          className="min-w-[140px] border bg-background px-2 py-2 text-center text-xs font-semibold text-muted-foreground"
                        >
                          {formatHour(h)}
                        </th>
                      ))}
                      <th className="min-w-[48px] border bg-muted/60 px-1 py-2 text-center text-[9px] uppercase tracking-wide text-muted-foreground/60">
                        Almoço
                      </th>
                      {AFTERNOON_SLOTS.map((h) => (
                        <th
                          key={h}
                          className="min-w-[140px] border bg-background px-2 py-2 text-center text-xs font-semibold text-muted-foreground"
                        >
                          {formatHour(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {capacities.map((cap) => (
                      <tr key={`${cap.technician_id}::${cap.work_date}`} className="hover:bg-muted/20">
                        {/* Técnico + data (sticky esquerdo) */}
                        <td className="sticky left-0 z-[4] min-w-[180px] border bg-background px-4 py-2 align-top">
                          <p className="text-sm font-medium text-foreground">
                            {cap.technician_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format(parseISO(cap.work_date), "dd/MM (EEE)", { locale: ptBR })}
                          </p>
                        </td>

                        {/* Slots da manhã */}
                        {MORNING_SLOTS.map((hour) => (
                          <TechSlot
                            key={hour}
                            slotId={`${cap.technician_id}::${cap.work_date}::${hour}`}
                            order={getSlotOrder(cap.technician_id, cap.work_date, hour)}
                            block={getSlotBlock(cap.technician_id, cap.work_date, hour)}
                            onClickFree={() => handleSlotClick(cap.technician_id, cap.work_date, hour)}
                            onClickBlock={handleDeleteBlock}
                            onClickOrder={handleOpenOsDetail}
                          />
                        ))}

                        {/* Divisor de almoço */}
                        <td className="min-w-[48px] border bg-muted/30" />

                        {/* Slots da tarde */}
                        {AFTERNOON_SLOTS.map((hour) => (
                          <TechSlot
                            key={hour}
                            slotId={`${cap.technician_id}::${cap.work_date}::${hour}`}
                            order={getSlotOrder(cap.technician_id, cap.work_date, hour)}
                            block={getSlotBlock(cap.technician_id, cap.work_date, hour)}
                            onClickFree={() => handleSlotClick(cap.technician_id, cap.work_date, hour)}
                            onClickBlock={handleDeleteBlock}
                            onClickOrder={handleOpenOsDetail}
                          />
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                </>
              )}
            </div>
          </main>
        </div>
      </div>

      {/* DragOverlay — FORA do overflow-x-auto, dentro do DndContext (Regra 4) */}
      <DragOverlay dropAnimation={null}>
        {activeOrder && (
          <div className="w-[200px] rotate-1 cursor-grabbing rounded-lg border bg-card px-3 py-2.5 shadow-xl">
            <BacklogCardView order={activeOrder} />
          </div>
        )}
      </DragOverlay>

      {/* OsDetailDialog — montado fora de loops (Regra 5) */}
      <OsDetailDialog
        open={osDetailOpen}
        order={selectedOs}
        onOpenChange={setOsDetailOpen}
        onConfirmed={handleOsConfirmed}
        onDeleted={handleOsDeleted}
        onRescheduled={handleOsRescheduled}
      />

      {/* AgendaBlockDialog — montado fora de loops (Regra 5) */}
      <AgendaBlockDialog
        open={blockDialogOpen}
        onOpenChange={setBlockDialogOpen}
        slot={blockingSlot}
        blockReasons={blockReasons}
        onSuccess={(block) => setAgendaBlocks((prev) => [...prev, block])}
      />

      {/* GenerateCapacityDialog — montado fora de loops (Regra 5) */}
      <GenerateCapacityDialog
        open={generateCapacityOpen}
        onOpenChange={setGenerateCapacityOpen}
        technicians={technicians}
        onGenerated={(dateFrom, dateTo, techIds) => {
          // Sincroniza filtros com as datas geradas para o refetch ser exato
          setPendingFrom(dateFrom);
          setPendingTo(dateTo);
          setPendingTechIds(techIds);
          setFilterDateFrom(dateFrom);
          setFilterDateTo(dateTo);
          setFilterTechIds(techIds);
          // fetchCapacities será disparado pelo useEffect [filterDateFrom, filterDateTo, filterTechIds]
          // mas também chamamos com override para garantir (evita closure stale)
          fetchCapacities(dateFrom, dateTo, techIds);
        }}
      />
    </DndContext>
  );
}
