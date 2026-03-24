import Image from "next/image";
import { login } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-md px-4">
      {/* Logo */}
      <Image
        src="/logo-noxcom.png"
        alt="Logo NOXCOM"
        width={220}
        height={80}
        className="object-contain w-auto h-16"
        priority
      />

      {/* Card de Login */}
      <div className="w-full rounded-xl border bg-card p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-secondary">
            Entrar no Sistema
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Acesse com seu e-mail e senha
          </p>
        </div>

        {/* Mensagem de Erro */}
        {error && (
          <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Formulário */}
        <form action={login} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="email"
              className="text-sm font-medium text-foreground"
            >
              E-mail
            </label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="seu@email.com"
              required
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="password"
              className="text-sm font-medium text-foreground"
            >
              Senha
            </label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="••••••••"
              required
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors"
            />
          </div>

          <button
            type="submit"
            className="mt-2 h-10 w-full rounded-md bg-primary text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            Entrar
          </button>
        </form>
      </div>

      {/* Rodapé */}
      <p className="text-xs text-muted-foreground">
        NOXCOM © {new Date().getFullYear()} — Todos os direitos reservados
      </p>
    </div>
  );
}
