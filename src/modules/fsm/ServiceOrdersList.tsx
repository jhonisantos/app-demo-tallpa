"use client";

import { useEffect, useState, useTransition } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  ClipboardList,
  Plus,
  Loader2,
  Calendar,
  ClipboardCheck,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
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
  createServiceOrderSchema,
  SERVICE_ORDER_STATUSES,
  type CreateServiceOrderData,
  type ServiceOrder,
  type ServiceOrderStatus,
} from "@/modules/fsm/schemas";
import { createServiceOrder } from "@/modules/fsm/actions";

// ─── Config de status de OS ───────────────────────────────────────────────────
const SO_STATUS_CONFIG: Record<
  ServiceOrderStatus,
  { label: string; className: string }
> = {
  pending:     { label: "Pendente",      className: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" },
  in_progress: { label: "Em Andamento",  className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" },
  completed:   { label: "Concluída",     className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400" },
  cancelled:   { label: "Cancelada",     className: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400" },
};

// ─── Dialog de Criação de OS ──────────────────────────────────────────────────
function CreateServiceOrderDialog({
  phaseId,
  projectId,
  companyId,
  onSuccess,
}: {
  phaseId: string;
  projectId: string;
  companyId: string | null;
  onSuccess: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const form = useForm<CreateServiceOrderData>({
    resolver: zodResolver(createServiceOrderSchema),
    defaultValues: { title: "", description: "", scheduled_at: "" },
  });

  // Regra 2: limpa o formulário ao fechar
  useEffect(() => {
    if (!open) {
      form.reset({ title: "", description: "", scheduled_at: "" });
      form.clearErrors();
    }
  }, [open, form]);

  function onSubmit(data: CreateServiceOrderData) {
    startTransition(async () => {
      const result = await createServiceOrder(phaseId, projectId, companyId, data);
      if ('error' in result) {
        toast.error(result.error);
      } else {
        toast.success("Ordem de Serviço criada!");
        setOpen(false);
        onSuccess();
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50">
        <Plus className="h-3.5 w-3.5" />
        Nova OS
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova Ordem de Serviço</DialogTitle>
          <DialogDescription>
            Crie uma OS vinculada a esta fase. O técnico será atribuído posteriormente.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Título */}
          <div className="space-y-1.5">
            <Label htmlFor="so-title">
              Título <span className="text-destructive">*</span>
            </Label>
            <Controller
              control={form.control}
              name="title"
              render={({ field }) => (
                <Input
                  {...field}
                  id="so-title"
                  placeholder="Fusão de Fibra — Bloco A"
                  aria-invalid={!!form.formState.errors.title}
                />
              )}
            />
            {form.formState.errors.title && (
              <p className="text-xs text-destructive">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          {/* Descrição */}
          <div className="space-y-1.5">
            <Label htmlFor="so-description">Descrição</Label>
            <Controller
              control={form.control}
              name="description"
              render={({ field }) => (
                <textarea
                  {...field}
                  id="so-description"
                  rows={3}
                  placeholder="Descrição do serviço"
                  className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 resize-none"
                />
              )}
            />
          </div>

          {/* Data Agendada */}
          <div className="space-y-1.5">
            <Label htmlFor="so-scheduled">Data Agendada</Label>
            <Controller
              control={form.control}
              name="scheduled_at"
              render={({ field }) => (
                <Input {...field} id="so-scheduled" type="date" />
              )}
            />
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
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                "Criar OS"
              )}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Componente Principal ─────────────────────────────────────────────────────
export default function ServiceOrdersList({
  phaseId,
  projectId,
  companyId,
}: {
  phaseId: string;
  projectId: string;
  companyId: string | null;
}) {
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  async function fetchOrders() {
    setIsLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("service_orders")
      .select("*")
      .eq("phase_id", phaseId)
      .order("created_at", { ascending: true });

    if (!error && data) {
      setOrders(data as ServiceOrder[]);
    }
    setIsLoading(false);
  }

  // Regra 8 (lazy fetch): carrega apenas ao abrir o Sheet, reage a phaseId
  useEffect(() => {
    if (phaseId) fetchOrders();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phaseId]);

  return (
    <div className="rounded-lg border p-5 space-y-4">
      {/* Header da seção */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">Ordens de Serviço</h3>
          {!isLoading && (
            <span className="text-xs text-muted-foreground">({orders.length})</span>
          )}
        </div>
        <CreateServiceOrderDialog
          phaseId={phaseId}
          projectId={projectId}
          companyId={companyId}
          onSuccess={fetchOrders}
        />
      </div>

      {/* Lista */}
      {isLoading ? (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <ClipboardCheck className="h-8 w-8 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">
            Nenhuma OS vinculada a esta fase.
          </p>
          <p className="text-xs text-muted-foreground">
            Crie a primeira OS usando o botão acima.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {orders.map((order) => {
            const cfg = SO_STATUS_CONFIG[order.status];
            return (
              <li
                key={order.id}
                className="flex items-start gap-3 rounded-lg border bg-muted/20 px-4 py-3"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-foreground truncate">
                      {order.title}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cfg.className}`}
                    >
                      {cfg.label}
                    </span>
                  </div>

                  {order.description && (
                    <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                      {order.description}
                    </p>
                  )}

                  {order.scheduled_at && (
                    <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(order.scheduled_at), "dd/MM/yyyy", { locale: ptBR })}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
