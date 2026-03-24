"use client";

import { useEffect, useTransition } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X, Loader2, Trash2, HardHat } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { z } from "zod";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  dealFormSchema,
  PIPELINE_STAGES,
  STAGE_LABELS,
} from "@/modules/crm/schemas";
import { updateDeal, deleteDeal } from "@/modules/crm/actions";
import { createProjectFromDeal } from "@/modules/projects/actions";
import type { Deal, CompanyOption } from "@/modules/crm/PipelineBoard";
import ActivitiesList from "@/modules/crm/ActivitiesList";

type DealFormValues = z.infer<typeof dealFormSchema>;

interface DealDetailsSheetProps {
  deal: Deal | null;
  open: boolean;
  onClose: () => void;
  companies: CompanyOption[];
}

export default function DealDetailsSheet({
  deal,
  open,
  onClose,
  companies,
}: DealDetailsSheetProps) {
  const [isSaving, startSaveTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const [isProjectGenerating, startProjectGeneration] = useTransition();
  const isPending = isSaving || isDeleting || isProjectGenerating;

  const form = useForm<DealFormValues>({
    resolver: zodResolver(dealFormSchema),
    defaultValues: {
      title: "",
      company_id: "",
      value: undefined,
      stage: "prospeccao",
      expected_close_date: "",
      notes: "",
    },
  });

  // Injeta dados frescos ao abrir e limpa ao fechar
  useEffect(() => {
    if (deal) {
      form.reset({
        title: deal.title || "",
        company_id: deal.company_id || "",
        value: deal.value || undefined,
        stage: deal.stage || "prospeccao",
        expected_close_date: deal.expected_close_date || "",
        notes: deal.notes || "",
      });
      form.clearErrors();
    } else {
      form.reset();
    }
  }, [deal, form]);

  function onSubmit(data: DealFormValues) {
    if (!deal) return;
    startSaveTransition(async () => {
      const result = await updateDeal(deal.id, data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Oportunidade atualizada!");
      onClose();
    });
  }

  function handleDelete() {
    if (!deal) return;
    if (!window.confirm("Tem certeza que deseja excluir esta oportunidade?")) return;

    startDeleteTransition(async () => {
      const result = await deleteDeal(deal.id);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Oportunidade excluída.");
      onClose();
    });
  }

  // --- Handoff Vendas -> Operação ---
  async function handleCreateProject() {
    if (!deal) return;
    
    startProjectGeneration(async () => {
      const result = await createProjectFromDeal(deal.id);
      
      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success("Handoff concluído! Obra Gerada para a Engenharia.");
    });
  }

  return (
    <>
      {/* Overlay */}
      {open && (
        <div className="fixed inset-0 z-40 bg-black/50" onClick={onClose} />
      )}

      {/* Sheet */}
      <div
        className={`fixed inset-y-0 right-0 z-50 w-full max-w-xl transform bg-background shadow-xl transition-transform duration-300 ease-in-out flex flex-col ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b px-6 py-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Editar Oportunidade
              </h2>
              <p className="text-sm text-muted-foreground">
                {deal?.companies?.trading_name ?? ""}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Content Scrollable Area */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-8">
            {/* Smart Button / Handoff Vendas -> Operação */}
            {deal?.stage === "contrato_fechado" && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      🎉 Contrato Fechado!
                    </h3>
                    <p className="text-xs text-emerald-600 dark:text-emerald-500">
                      A jornada comercial terminou. Envie os dados para a Operação iniciar a execução.
                    </p>
                  </div>
                  
                  {deal.projects && deal.projects.length > 0 ? (
                    <Link
                      href={`/obras/${deal.projects[0].id}`}
                      className="inline-flex h-9 items-center gap-2 rounded-md border border-input bg-background/50 px-4 text-xs font-medium text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                    >
                      <HardHat size={14} />
                      Visualizar Obra
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={handleCreateProject}
                      disabled={isProjectGenerating}
                      className="inline-flex h-9 items-center gap-2 rounded-md bg-emerald-600 px-4 text-xs font-medium text-white shadow hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {isProjectGenerating ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />
                          Gerando Obra...
                        </>
                      ) : (
                        <>
                          <HardHat size={14} />
                          Gerar Obra
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            )}

            <form id="deal-edit-form" onSubmit={form.handleSubmit(onSubmit)}>
              <div className="space-y-6">
              {/* Dados da Oportunidade */}
              <fieldset className="space-y-4">
                <legend className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Dados da Oportunidade
                </legend>

                {/* Título */}
                <Field
                  label="Título *"
                  error={form.formState.errors.title?.message}
                >
                  <Controller
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <input
                        {...field}
                        placeholder="Adicione um título"
                        className={inputClass(!!form.formState.errors.title)}
                      />
                    )}
                  />
                </Field>

                {/* Cliente */}
                <Field
                  label="Cliente *"
                  error={form.formState.errors.company_id?.message}
                >
                  <Controller
                    control={form.control}
                    name="company_id"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger
                          className={`w-full h-10 ${
                            form.formState.errors.company_id
                              ? "border-destructive"
                              : ""
                          }`}
                        >
                          <SelectValue placeholder="Selecione um cliente">
                            {companies.find((c) => c.id === field.value)
                              ?.trading_name}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {companies.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.trading_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </Field>

                {/* Valor + Estágio */}
                <div className="grid grid-cols-2 gap-4">
                  <Field
                    label="Valor (R$)"
                    error={form.formState.errors.value?.message}
                  >
                    <Controller
                      control={form.control}
                      name="value"
                      render={({ field }) => (
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0,00"
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(
                              e.target.value === ""
                                ? undefined
                                : parseFloat(e.target.value)
                            )
                          }
                          onBlur={field.onBlur}
                          name={field.name}
                          className={inputClass(!!form.formState.errors.value)}
                        />
                      )}
                    />
                  </Field>

                  <Field
                    label="Estágio *"
                    error={form.formState.errors.stage?.message}
                  >
                    <Controller
                      control={form.control}
                      name="stage"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger className="w-full h-10">
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            {PIPELINE_STAGES.map((s) => (
                              <SelectItem key={s} value={s}>
                                {STAGE_LABELS[s]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </Field>
                </div>
              </fieldset>

              {/* Detalhes */}
              <fieldset className="space-y-4">
                <legend className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Detalhes
                </legend>

                <Field
                  label="Previsão de Fechamento"
                  error={form.formState.errors.expected_close_date?.message}
                >
                  <Controller
                    control={form.control}
                    name="expected_close_date"
                    render={({ field }) => (
                      <input
                        {...field}
                        value={field.value ?? ""}
                        type="date"
                        className={inputClass(
                          !!form.formState.errors.expected_close_date
                        )}
                      />
                    )}
                  />
                </Field>

                <Field
                  label="Observações"
                  error={form.formState.errors.notes?.message}
                >
                  <Controller
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <textarea
                        {...field}
                        value={field.value ?? ""}
                        rows={5}
                        placeholder="Observações"
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors resize-none"
                      />
                    )}
                  />
                </Field>
              </fieldset>
            </div>
            </form>

            <hr className="border-border" />
            
            {/* Secção de Atividades (Lazy Loaded via Client Component) */}
            {deal && <ActivitiesList dealId={deal.id} />}
          </div>

          {/* Footer — delete à esquerda, ações à direita */}
          <div className="flex items-center justify-between gap-3 border-t px-6 py-4">
            <button
              type="button"
              onClick={handleDelete}
              disabled={isPending}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-destructive px-4 text-sm font-medium text-destructive-foreground shadow transition-colors hover:bg-destructive/90 disabled:opacity-50"
            >
              {isDeleting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Trash2 size={16} />
              )}
              Excluir
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isPending}
                className="h-10 rounded-md px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                form="deal-edit-form"
                type="submit"
                disabled={isPending}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Salvar Alterações"
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* ─── Helpers ─────────────────────────────────────────────── */

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-foreground">{label}</label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function inputClass(hasError: boolean) {
  return `h-10 w-full rounded-md border px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 transition-colors ${
    hasError
      ? "border-destructive focus:ring-destructive/50"
      : "border-input bg-background focus:ring-primary/50 focus:border-primary"
  }`;
}
