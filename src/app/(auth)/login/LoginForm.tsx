"use client";

import { useForm } from "react-hook-form";
import { useTransition } from "react";
import { login } from "./actions";

type LoginFormData = {
  email: string;
  password: string;
};

export function LoginForm({ error }: { error?: string }) {
  const [isPending, startTransition] = useTransition();

  const { register, handleSubmit } = useForm<LoginFormData>({
    defaultValues: {
      email: "demo@tallpa.com.br",
      password: "demo@tallpa2024",
    },
  });

  function onSubmit(data: LoginFormData) {
    const formData = new FormData();
    formData.set("email", data.email);
    formData.set("password", data.password);
    startTransition(async () => {
      await login(formData);
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-sm font-medium text-white/80">
          E-mail
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          {...register("email")}
          className="h-11 w-full rounded-lg border border-white/10 bg-white/5 px-3 text-sm text-white placeholder:text-white/30 focus:border-[#00C2FF]/50 focus:outline-none focus:ring-2 focus:ring-[#00C2FF]/20 transition-all"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-sm font-medium text-white/80">
          Senha
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          {...register("password")}
          className="h-11 w-full rounded-lg border border-white/10 bg-white/5 px-3 text-sm text-white placeholder:text-white/30 focus:border-[#00C2FF]/50 focus:outline-none focus:ring-2 focus:ring-[#00C2FF]/20 transition-all"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="mt-3 h-12 w-full rounded-lg bg-[#3B82F6] text-sm font-semibold text-white shadow-[0_0_24px_rgba(59,130,246,0.4)] transition-all hover:bg-[#2563EB] hover:shadow-[0_0_32px_rgba(59,130,246,0.6)] disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isPending ? "Entrando..." : "Acessar Demonstração"}
      </button>
    </form>
  );
}
