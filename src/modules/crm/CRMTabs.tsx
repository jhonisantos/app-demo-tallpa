"use client";

import { useState } from "react";
import type { Deal } from "@/modules/crm/PipelineBoard";
import PipelineBoard from "@/modules/crm/PipelineBoard";
import CreateCompanySheet from "@/modules/crm/CreateCompanySheet";
import CreateDealSheet from "@/modules/crm/CreateDealSheet";
import DealDetailsSheet from "@/modules/crm/DealDetailsSheet";

interface CompanyOption {
  id: string;
  trading_name: string;
}

interface CRMTabsProps {
  companiesContent: React.ReactNode;
  deals: Deal[];
  companies: CompanyOption[];
}

const tabs = [
  { key: "clientes", label: "Clientes" },
  { key: "funil", label: "Funil de Vendas" },
] as const;

type TabKey = (typeof tabs)[number]["key"];

export default function CRMTabs({
  companiesContent,
  deals,
  companies,
}: CRMTabsProps) {
  const [active, setActive] = useState<TabKey>("clientes");
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);

  return (
    <div className="space-y-6">
      {/* Tab bar + Action button — mesma linha, botão fixo à direita */}
      <div className="flex items-center justify-between border-b">
        <div className="flex">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActive(tab.key)}
              className={`relative px-4 py-2.5 text-sm font-medium transition-colors ${
                active === tab.key
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
              {active === tab.key && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-primary" />
              )}
            </button>
          ))}
        </div>

        {/* Botão de ação primária — âncora fixa, nunca se move */}
        <div className="pb-2.5">
          {active === "clientes" ? (
            <CreateCompanySheet />
          ) : (
            <CreateDealSheet companies={companies} />
          )}
        </div>
      </div>

      {/* Tab Content */}
      {active === "clientes" && companiesContent}
      {active === "funil" && (
        <PipelineBoard
          deals={deals}
          onDealSelect={setSelectedDeal}
        />
      )}

      {/* DealDetailsSheet — isolado no nível do CRMTabs, fora do PipelineBoard */}
      <DealDetailsSheet
        deal={selectedDeal}
        open={!!selectedDeal}
        onClose={() => setSelectedDeal(null)}
        companies={companies}
      />
    </div>
  );
}
