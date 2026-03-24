"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { companyFormSchema, type CompanyFormData } from "@/modules/crm/schemas";
import { createCompany } from "@/modules/crm/actions";

export default function CreateCompanySheet() {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const form = useForm<CompanyFormData>({
    resolver: zodResolver(companyFormSchema),
    defaultValues: {
      trading_name: "",
      legal_name: "",
      cnpj: "",
      email: "",
      phone: "",
      zip_code: "",
      address: "",
      city: "",
      state: "",
      notes: "",
    },
  });

  function onSubmit(data: CompanyFormData) {
    startTransition(async () => {
      const result = await createCompany(data);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success("Cliente cadastrado com sucesso!");
      form.reset();
      setOpen(false);
    });
  }

  return (
    <>
      {/* Trigger Button */}
      <button
        onClick={() => setOpen(true)}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
      >
        <Plus size={18} />
        Novo Cliente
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
                Novo Cliente
              </h2>
              <p className="text-sm text-muted-foreground">
                Preencha os dados da empresa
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
              {/* Dados Principais */}
              <fieldset className="space-y-4">
                <legend className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Dados Principais
                </legend>

                <Field
                  label="Nome Fantasia *"
                  error={form.formState.errors.trading_name?.message}
                >
                  <input
                    {...form.register("trading_name")}
                    placeholder="Noxcom"
                    className={fieldClass(!!form.formState.errors.trading_name)}
                  />
                </Field>

                <Field
                  label="Razão Social"
                  error={form.formState.errors.legal_name?.message}
                >
                  <input
                    {...form.register("legal_name")}
                    placeholder="Noxcom"
                    className={fieldClass(!!form.formState.errors.legal_name)}
                  />
                </Field>

                <Field
                  label="CNPJ"
                  error={form.formState.errors.cnpj?.message}
                >
                  <input
                    {...form.register("cnpj")}
                    placeholder="00.000.000/0000-00"
                    className={fieldClass(!!form.formState.errors.cnpj)}
                  />
                </Field>

                <div className="grid grid-cols-2 gap-4">
                  <Field
                    label="E-mail"
                    error={form.formState.errors.email?.message}
                  >
                    <input
                      {...form.register("email")}
                      type="email"
                      placeholder="contato@empresa.com"
                      className={fieldClass(!!form.formState.errors.email)}
                    />
                  </Field>

                  <Field
                    label="Telefone"
                    error={form.formState.errors.phone?.message}
                  >
                    <input
                      {...form.register("phone")}
                      placeholder="(00) 00000-0000"
                      className={fieldClass(!!form.formState.errors.phone)}
                    />
                  </Field>
                </div>
              </fieldset>

              {/* Endereço */}
              <fieldset className="space-y-4">
                <legend className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Endereço
                </legend>

                <div className="grid grid-cols-3 gap-4">
                  <Field
                    label="CEP"
                    error={form.formState.errors.zip_code?.message}
                  >
                    <input
                      {...form.register("zip_code")}
                      placeholder="00000-000"
                      className={fieldClass(!!form.formState.errors.zip_code)}
                    />
                  </Field>

                  <div className="col-span-2">
                    <Field
                      label="Cidade"
                      error={form.formState.errors.city?.message}
                    >
                      <input
                        {...form.register("city")}
                        placeholder="Cidade"
                        className={fieldClass(!!form.formState.errors.city)}
                      />
                    </Field>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-4">
                  <div className="col-span-3">
                    <Field
                      label="Endereço"
                      error={form.formState.errors.address?.message}
                    >
                      <input
                        {...form.register("address")}
                        placeholder="Rua, número, bairro"
                        className={fieldClass(!!form.formState.errors.address)}
                      />
                    </Field>
                  </div>

                  <Field
                    label="UF"
                    error={form.formState.errors.state?.message}
                  >
                    <input
                      {...form.register("state")}
                      placeholder="SP"
                      maxLength={2}
                      className={fieldClass(!!form.formState.errors.state)}
                    />
                  </Field>
                </div>
              </fieldset>

              {/* Observações */}
              <fieldset className="space-y-4">
                <legend className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Observações
                </legend>

                <Field
                  label="Notas internas"
                  error={form.formState.errors.notes?.message}
                >
                  <textarea
                    {...form.register("notes")}
                    rows={3}
                    placeholder="Observações"
                    className={fieldClass(!!form.formState.errors.notes)}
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

function fieldClass(hasError: boolean) {
  return `h-10 w-full rounded-md border px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 transition-colors ${
    hasError
      ? "border-destructive focus:ring-destructive/50"
      : "border-input bg-background focus:ring-primary/50 focus:border-primary"
  }`;
}
