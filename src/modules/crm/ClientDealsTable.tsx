"use client";

import { useState } from "react";
import type { Deal } from "@/modules/crm/PipelineBoard";
import { STAGE_LABELS, type PipelineStage } from "@/modules/crm/schemas";
import DealDetailsSheet from "@/modules/crm/DealDetailsSheet";

interface CompanyOption {
  id: string;
  trading_name: string;
}

interface ClientDealsTableProps {
  deals: Deal[];
  companies: CompanyOption[];
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

const STAGE_COLORS: Record<PipelineStage, string> = {
  prospeccao: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  visita_tecnica: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  proposta_enviada: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  contrato_fechado: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  perdido: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

export default function ClientDealsTable({ deals, companies }: ClientDealsTableProps) {
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);

  // Certificar tipo do array local
  const sortedDeals = [...deals].sort(
    (a, b) => new Date(b.created_at || "").getTime() - new Date(a.created_at || "").getTime()
  );

  return (
    <>
      {sortedDeals.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card py-12">
          <p className="text-sm text-muted-foreground">
            Nenhuma oportunidade registrada para este cliente ainda.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border bg-card shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="px-4 py-3 font-medium text-muted-foreground">
                  Título da Oportunidade
                </th>
                <th className="px-4 py-3 font-medium text-muted-foreground">
                  Estágio
                </th>
                <th className="px-4 py-3 font-medium text-muted-foreground text-right">
                  Valor
                </th>
                <th className="px-4 py-3 font-medium text-muted-foreground text-right">
                  Data Prev.
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {sortedDeals.map((deal) => {
                const stageLabel =
                  STAGE_LABELS[deal.stage as PipelineStage] || deal.stage;
                const stageColor =
                  STAGE_COLORS[deal.stage as PipelineStage] ||
                  "bg-muted text-muted-foreground";

                return (
                  <tr
                    key={deal.id}
                    onClick={() => setSelectedDeal(deal)}
                    className="hover:bg-muted/30 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3 font-medium text-foreground">
                      {deal.title}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${stageColor}`}
                      >
                        {stageLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {deal.value != null ? formatCurrency(deal.value) : "—"}
                    </td>
                    <td className="px-4 py-3 text-right text-muted-foreground">
                      {deal.expected_close_date
                        ? new Date(deal.expected_close_date).toLocaleDateString(
                            "pt-BR"
                          )
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* DealDetailsSheet — isolado, renderizado ao lado da tabela, não dentro do map */}
      <DealDetailsSheet
        deal={selectedDeal}
        open={!!selectedDeal}
        onClose={() => setSelectedDeal(null)}
        companies={companies}
      />
    </>
  );
}
