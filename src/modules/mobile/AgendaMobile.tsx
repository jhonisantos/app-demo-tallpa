"use client";

import { useState, useEffect, useTransition } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Dialog } from "@base-ui/react/dialog";
import type { ServiceOrderMobile } from "./schemas";
import {
  acceptScheduling,
  refuseScheduling,
  startRoute,
  completeService,
  recordConsent,
} from "./actions";

// ─── Props ────────────────────────────────────────────────────────────────────

interface AgendaMobileProps {
  orders: ServiceOrderMobile[];
}

// ─── AgendaMobile ─────────────────────────────────────────────────────────────

export function AgendaMobile({ orders }: AgendaMobileProps) {
  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 px-6 py-24 text-center">
        <div className="text-5xl">🎉</div>
        <p className="text-lg font-semibold">Nenhuma OS agendada para hoje</p>
        <p className="text-sm text-muted-foreground">
          Aproveite o dia! Novas ordens aparecerão aqui assim que forem despachadas.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      {orders.map((order) => (
        <OsLifecycleCard key={order.id} order={order} />
      ))}
    </div>
  );
}

// ─── OsLifecycleCard ──────────────────────────────────────────────────────────

function OsLifecycleCard({ order }: { order: ServiceOrderMobile }) {
  const [isPendingAccept, startAccept]    = useTransition();
  const [isPendingRefuse, startRefuse]    = useTransition();
  const [isPendingRoute, startRouteT]     = useTransition();
  const [isPendingComplete, startComplete] = useTransition();

  // Estado do modal de consentimento LGPD
  const [showConsentDialog, setShowConsentDialog] = useState(false);

  const anyPending =
    isPendingAccept || isPendingRefuse || isPendingRoute || isPendingComplete;

  // ── Handlers ──────────────────────────────────────────────────────────────

  function handleAccept() {
    startAccept(async () => {
      const res = await acceptScheduling(order.id);
      if ("error" in res) toast.error(res.error);
      else toast.success("Agendamento confirmado!");
    });
  }

  function handleRefuse() {
    startRefuse(async () => {
      const res = await refuseScheduling(order.id);
      if ("error" in res) toast.error(res.error);
      else toast.warning("Agendamento recusado.");
    });
  }

  function handleStartRoute() {
    startRouteT(async () => {
      const res = await startRoute(order.id);
      if ("error" in res) toast.error(res.error);
      else toast.success("Em rota! Boa viagem.");
    });
  }

  // Abre o modal de consentimento em vez de concluir diretamente
  function handleCompleteClick() {
    setShowConsentDialog(true);
  }

  // Chamado pelo ConsentDialog após ambos os checkboxes serem confirmados
  function handleConsentAndComplete() {
    startComplete(async () => {
      // 1. Registrar consentimento para fotos
      const resPhoto = await recordConsent({
        service_order_id: order.id,
        consent_type:     "photo_upload",
        consent_given:    true,
      });
      if ("error" in resPhoto) {
        toast.error(resPhoto.error);
        return;
      }

      // 2. Registrar consentimento para assinatura
      const resSig = await recordConsent({
        service_order_id: order.id,
        consent_type:     "signature",
        consent_given:    true,
      });
      if ("error" in resSig) {
        toast.error(resSig.error);
        return;
      }

      // 3. Concluir o serviço
      const res = await completeService(order.id);
      if ("error" in res) {
        toast.error(res.error);
      } else {
        toast.success("Serviço concluído!");
        setShowConsentDialog(false);
      }
    });
  }

  // ── Helpers de badge ──────────────────────────────────────────────────────

  const schedulingBadge = getSchedulingBadge(order.scheduling_status);
  const statusBadge = getStatusBadge(order.status);

  // ── Horário ───────────────────────────────────────────────────────────────

  const timeLabel = order.scheduled_at
    ? format(new Date(order.scheduled_at), "HH:mm", { locale: ptBR }) +
      (order.scheduled_end
        ? " → " + format(new Date(order.scheduled_end), "HH:mm", { locale: ptBR })
        : "")
    : null;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm">
      {/* Linha 1: número da OS + badge scheduling_status */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-muted-foreground">
          OS #{order.os_number}
        </span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${schedulingBadge.className}`}>
          {schedulingBadge.label}
        </span>
      </div>

      {/* Linha 2: título */}
      <h2 className="mb-1 text-lg font-bold leading-tight">{order.title}</h2>

      {/* Linha 3: contexto da fase */}
      {order.project_phases?.name && (
        <p className="mb-1 text-sm text-muted-foreground">
          {order.project_phases.name}
        </p>
      )}

      {/* Cliente */}
      {order.companies?.trading_name && (
        <p className="mb-2 text-xs text-muted-foreground">
          {order.companies.trading_name}
        </p>
      )}

      {/* Linha 4: horário */}
      {timeLabel && (
        <div className="mb-3 flex items-center gap-1.5 text-sm text-muted-foreground">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          {timeLabel}
        </div>
      )}

      {/* Linha 5: badge de status */}
      <div className="mb-4">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadge.className}`}>
          {statusBadge.label}
        </span>
      </div>

      {/* Linha 6: botões de ação condicional */}
      <ActionButtons
        order={order}
        anyPending={anyPending}
        isPendingAccept={isPendingAccept}
        isPendingRefuse={isPendingRefuse}
        isPendingRoute={isPendingRoute}
        isPendingComplete={isPendingComplete}
        onAccept={handleAccept}
        onRefuse={handleRefuse}
        onStartRoute={handleStartRoute}
        onComplete={handleCompleteClick}
      />

      {/* Modal de consentimento LGPD — fora de loops (Regra 5 PRD) */}
      <ConsentDialog
        open={showConsentDialog}
        onClose={() => setShowConsentDialog(false)}
        onConfirm={handleConsentAndComplete}
        isPending={isPendingComplete}
      />
    </div>
  );
}

// ─── ConsentDialog ────────────────────────────────────────────────────────────
// Modal LGPD: coleta consentimento explícito antes de concluir o serviço.
// LGPD Art. 7 I — consentimento inequívoco do titular dos dados.

interface ConsentDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isPending: boolean;
}

function ConsentDialog({ open, onClose, onConfirm, isPending }: ConsentDialogProps) {
  const [photoChecked, setPhotoChecked]         = useState(false);
  const [signatureChecked, setSignatureChecked] = useState(false);

  const bothChecked = photoChecked && signatureChecked;

  // Regra 2 PRD: limpar estado ao fechar
  useEffect(() => {
    if (!open) {
      setPhotoChecked(false);
      setSignatureChecked(false);
    }
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/60" />
        <Dialog.Popup className="fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl bg-background p-6 shadow-xl outline-none">
          <Dialog.Title className="text-lg font-bold">
            Confirmação de Consentimento
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted-foreground">
            Para concluir o serviço, confirme os termos abaixo (LGPD — Lei nº 13.709/2018).
          </Dialog.Description>

          <div className="mt-5 space-y-4">
            {/* Consentimento para fotos */}
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={photoChecked}
                onChange={(e) => setPhotoChecked(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 rounded border-input accent-primary"
              />
              <span className="text-sm leading-relaxed">
                Autorizo o registro fotográfico do serviço realizado para fins de documentação operacional.
              </span>
            </label>

            {/* Consentimento para assinatura */}
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={signatureChecked}
                onChange={(e) => setSignatureChecked(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 rounded border-input accent-primary"
              />
              <span className="text-sm leading-relaxed">
                Autorizo a coleta da assinatura digital do cliente responsável pelo recebimento do serviço.
              </span>
            </label>
          </div>

          <div className="mt-6 flex flex-col gap-2">
            <button
              onClick={onConfirm}
              disabled={!bothChecked || isPending}
              className="flex h-14 w-full items-center justify-center rounded-xl bg-emerald-700 text-lg font-semibold text-white transition-opacity disabled:opacity-50 active:opacity-80"
            >
              {isPending ? "Registrando..." : "Confirmar e Concluir"}
            </button>
            <Dialog.Close className="flex h-12 w-full items-center justify-center rounded-xl border text-sm font-medium text-muted-foreground transition-opacity active:opacity-70">
              Cancelar
            </Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// ─── ActionButtons ────────────────────────────────────────────────────────────

interface ActionButtonsProps {
  order: ServiceOrderMobile;
  anyPending: boolean;
  isPendingAccept: boolean;
  isPendingRefuse: boolean;
  isPendingRoute: boolean;
  isPendingComplete: boolean;
  onAccept: () => void;
  onRefuse: () => void;
  onStartRoute: () => void;
  onComplete: () => void;
}

function ActionButtons({
  order,
  anyPending,
  isPendingAccept,
  isPendingRefuse,
  isPendingRoute,
  isPendingComplete,
  onAccept,
  onRefuse,
  onStartRoute,
  onComplete,
}: ActionButtonsProps) {
  const { status, scheduling_status } = order;

  // OS concluída — sem ação disponível
  if (status === "completed") {
    return (
      <div className="flex items-center justify-center rounded-xl bg-emerald-50 py-3 text-sm font-medium text-emerald-700">
        ✓ Serviço concluído
      </div>
    );
  }

  // OS recusada — sem ação disponível
  if (scheduling_status === "refused_by_tech") {
    return (
      <div className="flex items-center justify-center rounded-xl bg-red-50 py-3 text-sm font-medium text-red-600">
        Agendamento recusado
      </div>
    );
  }

  // Aguardando confirmação do técnico
  if (scheduling_status === "unconfirmed") {
    return (
      <div className="flex flex-col gap-2">
        <button
          onClick={onAccept}
          disabled={anyPending}
          className="flex h-14 w-full items-center justify-center rounded-xl bg-emerald-600 text-lg font-semibold text-white transition-opacity disabled:opacity-60 active:opacity-80"
        >
          {isPendingAccept ? "Confirmando..." : "✓  Aceitar Agendamento"}
        </button>
        <button
          onClick={onRefuse}
          disabled={anyPending}
          className="flex h-14 w-full items-center justify-center rounded-xl border border-red-400 text-lg font-semibold text-red-600 transition-opacity disabled:opacity-60 active:opacity-80"
        >
          {isPendingRefuse ? "Recusando..." : "✕  Recusar"}
        </button>
      </div>
    );
  }

  // Confirmado, ainda não iniciou rota
  if (scheduling_status === "confirmed" && status === "pending") {
    return (
      <button
        onClick={onStartRoute}
        disabled={anyPending}
        className="flex h-14 w-full items-center justify-center rounded-xl bg-blue-600 text-lg font-semibold text-white transition-opacity disabled:opacity-60 active:opacity-80"
      >
        {isPendingRoute ? "Iniciando..." : "🚗  Em Rota"}
      </button>
    );
  }

  // Em rota / executando — abre modal de consentimento
  if (scheduling_status === "confirmed" && status === "in_progress") {
    return (
      <button
        onClick={onComplete}
        disabled={anyPending}
        className="flex h-14 w-full items-center justify-center rounded-xl bg-emerald-700 text-lg font-semibold text-white transition-opacity disabled:opacity-60 active:opacity-80"
      >
        {isPendingComplete ? "Concluindo..." : "✓  Concluir Serviço"}
      </button>
    );
  }

  return null;
}

// ─── Helpers de badge ─────────────────────────────────────────────────────────

function getSchedulingBadge(
  schedulingStatus: ServiceOrderMobile["scheduling_status"]
): { label: string; className: string } {
  switch (schedulingStatus) {
    case "confirmed":
      return {
        label: "Confirmado",
        className: "bg-emerald-100 text-emerald-700",
      };
    case "refused_by_tech":
      return {
        label: "Recusado",
        className: "bg-red-100 text-red-700",
      };
    case "unconfirmed":
    default:
      return {
        label: "Pendente de confirmação",
        className: "bg-amber-100 text-amber-700",
      };
  }
}

function getStatusBadge(
  status: ServiceOrderMobile["status"]
): { label: string; className: string } {
  switch (status) {
    case "in_progress":
      return {
        label: "Em andamento",
        className: "bg-blue-100 text-blue-700",
      };
    case "completed":
      return {
        label: "Concluída",
        className: "bg-emerald-100 text-emerald-700",
      };
    case "cancelled":
      return {
        label: "Cancelada",
        className: "bg-zinc-100 text-zinc-600",
      };
    case "pending":
    default:
      return {
        label: "Pendente",
        className: "bg-zinc-100 text-zinc-600",
      };
  }
}
