"use client";

import { useEffect, useState, useTransition } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createBrowserClient } from "@supabase/ssr";
import { Loader2, Plus, MessageSquare, Phone, Calendar, Mail, FileText, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  activityFormSchema,
  ACTIVITY_TYPES,
  ACTIVITY_LABELS,
  type ActivityFormData,
  type ActivityType,
} from "@/modules/crm/schemas";
import { createDealActivity } from "@/modules/crm/actions";

interface Activity {
  id: string;
  type: ActivityType;
  description: string;
  scheduled_at: string | null;
  created_at: string;
}

interface ActivitiesListProps {
  dealId: string;
}

const emptyState = {
  deal_id: "",
  type: "note" as const,
  description: "",
  scheduled_at: "",
};

const ActivityIcon = ({ type }: { type: ActivityType }) => {
  switch (type) {
    case "call":
      return <Phone className="h-4 w-4 text-blue-500" />;
    case "visit":
      return <Calendar className="h-4 w-4 text-amber-500" />;
    case "email":
      return <Mail className="h-4 w-4 text-purple-500" />;
    case "proposal":
      return <FileText className="h-4 w-4 text-emerald-500" />;
    case "note":
    default:
      return <MessageSquare className="h-4 w-4 text-slate-500" />;
  }
};

export default function ActivitiesList({ dealId }: ActivitiesListProps) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isPending, startTransition] = useTransition();

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const form = useForm<ActivityFormData>({
    resolver: zodResolver(activityFormSchema),
    defaultValues: { ...emptyState, deal_id: dealId },
  });

  const fetchActivities = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("deal_activities")
      .select("id, type, description, scheduled_at, created_at")
      .eq("deal_id", dealId)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setActivities(data as Activity[]);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchActivities();
  }, [dealId]);

  useEffect(() => {
    if (!showForm) {
      form.reset({ ...emptyState, deal_id: dealId });
      form.clearErrors();
    }
  }, [showForm, dealId, form]);

  const onSubmit = (data: ActivityFormData) => {
    startTransition(async () => {
      const result = await createDealActivity(data);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success("Atividade salva com sucesso!");
      setShowForm(false);
      fetchActivities(); // Refresh the list without full page reload
    });
  };

  const inputClass = (error?: boolean) =>
    `flex h-10 w-full rounded-md border ${
      error ? "border-destructive focus-visible:ring-destructive/50" : "border-input"
    } bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50`;

  return (
    <div className="mt-6 flex flex-col space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground tracking-tight uppercase">
          Atividades
        </h3>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-xs font-medium focus-visible:outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-8 px-3"
        >
          {showForm ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Cancelar
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" />
              Adicionar
            </>
          )}
        </button>
      </div>

      {/* Inline Form */}
      {showForm && (
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="rounded-lg border bg-muted/40 p-4 space-y-4 shadow-inner"
        >
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Tipo da Atividade
              </label>
              <Controller
                control={form.control}
                name="type"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isPending}
                  >
                    <SelectTrigger className="w-full h-10 bg-background">
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      {ACTIVITY_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          <div className="flex items-center gap-2">
                            <ActivityIcon type={type} />
                            {ACTIVITY_LABELS[type]}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {form.formState.errors.type && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.type.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Data Agendada (Opcional)
              </label>
              <Controller
                control={form.control}
                name="scheduled_at"
                render={({ field }) => (
                  <input
                    {...field}
                    value={field.value ?? ""}
                    type="datetime-local"
                    className={inputClass(!!form.formState.errors.scheduled_at)}
                    disabled={isPending}
                  />
                )}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Descrição / Notas
            </label>
            <Controller
              control={form.control}
              name="description"
              render={({ field }) => (
                <textarea
                  {...field}
                  value={field.value ?? ""}
                  rows={2}
                  placeholder="Resumo da ligação, proposta enviada..."
                  className={inputClass(!!form.formState.errors.description)}
                  disabled={isPending}
                />
              )}
            />
            {form.formState.errors.description && (
              <p className="text-xs text-destructive">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium focus-visible:outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 px-4 shadow"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                "Salvar Atividade"
              )}
            </button>
          </div>
        </form>
      )}

      {/* Activities Timeline */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : activities.length === 0 ? (
          <div className="rounded-lg border border-dashed text-center py-8">
            <p className="text-xs text-muted-foreground">
              Nenhuma atividade registrada nesta oportunidade.
            </p>
          </div>
        ) : (
          <div className="relative border-l border-muted-foreground/20 ml-3 space-y-6 pb-2">
            {activities.map((activity) => (
              <div key={activity.id} className="relative pl-6">
                <span className="absolute -left-[13px] top-1 flex h-6 w-6 items-center justify-center rounded-full bg-background border shadow-sm">
                  <ActivityIcon type={activity.type} />
                </span>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">
                      {ACTIVITY_LABELS[activity.type]}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(activity.created_at).toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  {activity.scheduled_at && (
                    <span className="inline-flex text-[11px] font-medium text-amber-600 dark:text-amber-400">
                      Agendado para:{" "}
                      {new Date(activity.scheduled_at).toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5 whitespace-pre-wrap">
                    {activity.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
