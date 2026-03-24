"use client";

import { useState, useTransition, useOptimistic } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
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
import { type PipelineStage } from "@/modules/crm/schemas";
import { updateDeal } from "@/modules/crm/actions";

/* ─── Constantes ──────────────────────────────────────────── */

const STAGES: {
  key: PipelineStage;
  label: string;
  color: string;
}[] = [
  { key: "prospeccao", label: "Prospecção", color: "bg-blue-500" },
  { key: "visita_tecnica", label: "Visita Técnica", color: "bg-amber-500" },
  { key: "proposta_enviada", label: "Proposta Enviada", color: "bg-purple-500" },
  { key: "contrato_fechado", label: "Contrato Fechado", color: "bg-emerald-500" },
  { key: "perdido", label: "Perdido", color: "bg-red-500" },
];

/* ─── Tipos ───────────────────────────────────────────────── */

export interface Deal {
  id: string;
  title: string;
  value: number | null;
  stage: PipelineStage;
  expected_close_date: string | null;
  notes: string | null;
  company_id: string;
  companies: { trading_name: string } | null;
  projects?: { id: string }[];
  created_at?: string;
}

export interface CompanyOption {
  id: string;
  trading_name: string;
}

interface PipelineBoardProps {
  deals: Deal[];
  onDealSelect: (deal: Deal) => void;
}

/* ─── Helpers ─────────────────────────────────────────────── */

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

/* ─── CardView (visual puro, reutilizado no DragOverlay) ──── */

function CardView({ deal }: { deal: Deal }) {
  return (
    <>
      <h4 className="text-sm font-medium text-foreground line-clamp-2">
        {deal.title}
      </h4>
      <p className="mt-1 text-xs text-muted-foreground">
        {deal.companies?.trading_name ?? "—"}
      </p>
      {deal.value != null && deal.value > 0 && (
        <p className="mt-2 text-sm font-semibold text-primary">
          {formatCurrency(deal.value)}
        </p>
      )}
    </>
  );
}

/* ─── DraggableCard ───────────────────────────────────────── */

function DraggableCard({
  deal,
  onCardClick,
}: {
  deal: Deal;
  onCardClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: deal.id });

  return (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onCardClick}
      style={
        transform ? { transform: CSS.Translate.toString(transform) } : undefined
      }
      className={`group w-full rounded-lg border bg-card p-3 shadow-sm text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
        isDragging
          ? "opacity-40 cursor-grabbing shadow-none"
          : "cursor-grab hover:shadow-md hover:-translate-y-0.5 hover:border-primary/30"
      }`}
    >
      <CardView deal={deal} />
    </button>
  );
}

/* ─── DroppableColumn ─────────────────────────────────────── */

function DroppableColumn({
  stage,
  total,
  dealsCount,
  children,
}: {
  stage: (typeof STAGES)[number];
  total: number;
  dealsCount: number;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.key });

  return (
    <div
      ref={setNodeRef}
      className={`flex min-w-[280px] flex-1 flex-col rounded-xl border transition-colors ${
        isOver ? "border-primary/50 bg-primary/5" : "bg-muted/30"
      }`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <div className={`h-2.5 w-2.5 rounded-full ${stage.color}`} />
          <span className="text-sm font-semibold text-foreground">
            {stage.label}
          </span>
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 text-[10px] font-medium text-muted-foreground">
            {dealsCount}
          </span>
        </div>
        <span className="text-xs text-muted-foreground">
          {formatCurrency(total)}
        </span>
      </div>

      {/* Cards — min-h garante área droppável mesmo quando vazio */}
      <div className="flex flex-col gap-2 p-3 min-h-[80px]">
        {children}
      </div>
    </div>
  );
}

/* ─── PipelineBoard ───────────────────────────────────────── */

export default function PipelineBoard({ deals, onDealSelect }: PipelineBoardProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // Optimistic UI: reflete a mudança de estágio imediatamente no cliente
  const [optimisticDeals, applyOptimisticMove] = useOptimistic(
    deals,
    (state: Deal[], { id, stage }: { id: string; stage: PipelineStage }) =>
      state.map((d) => (d.id === id ? { ...d, stage } : d))
  );

  const sensors = useSensors(
    useSensor(PointerSensor, {
      // Exige 8px de movimento antes de ativar o drag, preservando o click
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const activeDeal = optimisticDeals.find((d) => d.id === activeId) ?? null;

  function handleDragStart({ active }: DragStartEvent) {
    setActiveId(active.id as string);
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    if (!over) return;

    const dealId = active.id as string;
    const newStage = over.id as PipelineStage;
    const deal = optimisticDeals.find((d) => d.id === dealId);

    // Ignora drop na mesma coluna
    if (!deal || deal.stage === newStage) return;

    startTransition(async () => {
      // 1. Atualiza UI instantaneamente
      applyOptimisticMove({ id: dealId, stage: newStage });

      // 2. Persiste no servidor
      const result = await updateDeal(dealId, { stage: newStage });
      if (result.error) {
        toast.error(result.error);
        // useOptimistic reverte automaticamente ao estado do servidor
      }
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {optimisticDeals.length} oportunidade
        {optimisticDeals.length !== 1 ? "s" : ""}
      </p>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        {/* overflow-x-auto isolado do DragOverlay e do DealDetailsSheet */}
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STAGES.map((stage) => {
            const stageDeals = optimisticDeals.filter(
              (d) => d.stage === stage.key
            );
            const total = stageDeals.reduce(
              (sum, d) => sum + (d.value ?? 0),
              0
            );

            return (
              <DroppableColumn
                key={stage.key}
                stage={stage}
                total={total}
                dealsCount={stageDeals.length}
              >
                {stageDeals.length === 0 ? (
                  <div className="flex items-center justify-center rounded-lg border border-dashed py-8">
                    <p className="text-xs text-muted-foreground">
                      Nenhuma oportunidade
                    </p>
                  </div>
                ) : (
                  stageDeals.map((deal) => (
                    <DraggableCard
                      key={deal.id}
                      deal={deal}
                      onCardClick={() => onDealSelect(deal)}
                    />
                  ))
                )}
              </DroppableColumn>
            );
          })}
        </div>

        {/* DragOverlay — renderizado fora do overflow-x-auto via portal */}
        <DragOverlay dropAnimation={null}>
          {activeDeal && (
            <div className="w-[256px] rotate-1 rounded-lg border bg-card p-3 shadow-xl cursor-grabbing">
              <CardView deal={activeDeal} />
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
