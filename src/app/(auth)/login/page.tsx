import { LoginForm } from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-md px-4">
      {/* Logo / Marca */}
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-3">
          {/* Ícone hexagonal estilizado */}
          <div
            className="flex h-12 w-12 items-center justify-center rounded-xl"
            style={{
              background: "linear-gradient(135deg, #00C2FF 0%, #3B82F6 100%)",
              boxShadow: "0 0 32px rgba(0,194,255,0.4)",
            }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              className="text-white"
            >
              <path
                d="M12 2L20 7V17L12 22L4 17V7L12 2Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M12 8V16M8 10L12 8L16 10"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <h1
              className="text-3xl font-extrabold tracking-widest text-white"
              style={{ fontFamily: "var(--font-geist), var(--font-inter), sans-serif" }}
            >
              TALLPA
            </h1>
            <p className="text-[10px] font-medium uppercase tracking-[0.3em] text-[#00C2FF]">
              Solutions
            </p>
          </div>
        </div>
        <p className="mt-1 text-sm text-white/40">
          Plataforma de Demonstração
        </p>
      </div>

      {/* Card de Login */}
      <div
        className="w-full rounded-2xl border border-white/8 p-8"
        style={{
          background: "rgba(17, 19, 24, 0.7)",
          backdropFilter: "blur(20px)",
          boxShadow:
            "0 0 60px rgba(0,194,255,0.06), inset 0 1px 0 rgba(255,255,255,0.06)",
        }}
      >
        <div className="mb-6 text-center">
          <h2 className="text-xl font-bold text-white">Entrar no Sistema</h2>
          <p className="mt-1 text-sm text-white/40">
            Acesso pré-configurado — apenas clique em entrar
          </p>
        </div>

        <LoginForm error={error} />
      </div>

      {/* Rodapé */}
      <p className="text-xs text-white/20">
        Tallpa Solutions © {new Date().getFullYear()} — Ambiente de demonstração
      </p>
    </div>
  );
}
