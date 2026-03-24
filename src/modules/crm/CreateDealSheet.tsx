"use client";

import { useState, useTransition, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, X, Loader2 } from "lucide-react";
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
import { createDeal } from "@/modules/crm/actions";

type DealFormValues = z.infer<typeof dealFormSchema>;

const emptyState = {
  title: "",
  company_id: "",
  value: undefined,
  stage: "prospeccao" as const,
  expected_close_date: "",
  notes: "",
};

interface CompanyOption {
  id: string;
  trading_name: string;
}

interface CreateDealSheetProps {
  companies: CompanyOption[];
}

export default function CreateDealSheet({ companies }: CreateDealSheetProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const form = useForm<DealFormValues>({
    resolver: zodResolver(dealFormSchema),
    defaultValues: emptyState,
  });

  // Limpa o formulário sempre que o sheet fechar
  useEffect(() => {
    if (!open) {
      form.reset(emptyState);
      form.clearErrors();
    }
  }, [open, form]);

  function onSubmit(data: DealFormValues) {
    startTransition(async () => {
      const result = await createDeal(data);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success("Oportunidade criada com sucesso!");
      form.reset(emptyState);
      form.clearErrors();
      setOpen(false);
    });
  }

  return (
    <>
      {/* Trigger */}
      <button
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
      >
        <Plus size={16} />
        Nova Oportunidade
      </button>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sheet */}
      <div
        className={`fixed inset-y-0 right-0 z-50 w-full max-w-lg transform bg-background shadow-xl transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b px-6 py-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Nova Oportunidade
              </h2>
              <p className="text-sm text-muted-foreground">
                Cadastre uma nova oportunidade de venda
              </p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Form */}
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex-1 overflow-y-auto px-6 py-4"
          >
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

                {/* Cliente (shadcn Select — base-ui) */}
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
                            {companies.find((c) => c.id === field.value)?.trading_name}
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
                        rows={3}
                        placeholder="Observações"
                        className={inputClass(!!form.formState.errors.notes)}
                      />
                    )}
                  />
                </Field>
              </fieldset>
            </div>
          </form>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t px-6 py-4">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-10 rounded-md px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              Cancelar
            </button>
            <button
              onClick={form.handleSubmit(onSubmit)}
              disabled={isPending}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {isPending ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Salvando...
                </>
              ) : (
                "Salvar"
              )}
            </button>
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
