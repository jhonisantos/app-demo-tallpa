import Link from "next/link";
import { Users, Search } from "lucide-react";
import { companyColumns, type Company } from "@/modules/crm/columns";

interface CompaniesTableProps {
  companies: Company[] | null;
  error: boolean;
}

export default function CompaniesTable({
  companies,
  error,
}: CompaniesTableProps) {
  return (
    <div className="space-y-4">
      {/* Tabela ou estado vazio */}
      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
          Erro ao carregar clientes. Verifique a conexão com o banco de dados.
        </div>
      ) : !companies || companies.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card py-16">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
            <Users size={28} className="text-muted-foreground" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-foreground">
            Nenhum cliente cadastrado
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Comece adicionando seu primeiro cliente ao sistema.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border bg-card shadow-sm">
          {/* Search bar */}
          <div className="flex items-center gap-2 border-b px-4 py-3">
            <Search size={16} className="text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              {companies.length} cliente{companies.length !== 1 ? "s" : ""}{" "}
              encontrado{companies.length !== 1 ? "s" : ""}
            </span>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/50">
                  {companyColumns.map((col) => (
                    <th
                      key={col.key}
                      className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground"
                    >
                      {col.label}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {companies.map((company) => (
                  <tr
                    key={company.id}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="px-4 py-3 text-sm font-medium text-foreground">
                      {company.trading_name}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {company.cnpj || "—"}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {company.email || "—"}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {company.phone || "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link 
                        href={`/crm/clientes/${company.id}`}
                        className="text-xs font-medium text-primary hover:text-primary/80 transition-colors"
                      >
                        Ver detalhes
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
