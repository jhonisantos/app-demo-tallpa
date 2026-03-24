import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ChevronRight, Building2, MapPin, Briefcase } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ClientDealsTable from "@/modules/crm/ClientDealsTable";

interface PageProps {
  params: Promise<{ id: string }>;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export default async function ClientProfilePage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  const { data: guardProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  if (!["gestor", "comercial", "admin"].includes(guardProfile?.role ?? "")) redirect("/");

  // Load the company with related deals
  const { data: company, error } = await supabase
    .from("companies")
    .select(
      "*, deals(id, title, value, stage, expected_close_date, notes, created_at, projects(id))"
    )
    .eq("id", id)
    .single();

  if (error || !company) {
    notFound();
  }

  // Typecasting deals to avoid TS errors from Supabase relation inference
  type DealProfile = {
    id: string;
    title: string;
    value: number | null;
    stage: string;
    expected_close_date: string | null;
    notes: string | null;
    created_at: string;
    projects?: { id: string }[];
    companies?: { trading_name: string } | null;
  };

  const deals = (company.deals as unknown as DealProfile[]) || [];
  
  // Inject company name to deals to reuse DealDetailsSheet which expects it
  const dealsWithCompany = deals.map(d => ({
    ...d,
    companies: { trading_name: company.trading_name }
  }));

  const totalDeals = deals.length;
  
  const pipelineDeals = deals.filter(d => d.stage !== "perdido" && d.stage !== "contrato_fechado");
  const valueInPipeline = pipelineDeals.reduce((sum, deal) => sum + (deal.value || 0), 0);
  
  const wonDeals = deals.filter(d => d.stage === "contrato_fechado");
  const wonValue = wonDeals.reduce((sum, deal) => sum + (deal.value || 0), 0);

  // Company options for the DealDetailsSheet edit dropdown
  // For the profile view, we only really need the current company, but we fetch all to allow changing the deal to another company
  const { data: allCompanies } = await supabase
    .from("companies")
    .select("id, trading_name")
    .order("trading_name");

  return (
    <div className="space-y-6">
      {/* Navigation Breadcrumb */}
      <nav className="flex items-center space-x-1 text-sm text-muted-foreground mb-4">
        <Link href="/crm" className="hover:text-foreground transition-colors">
          CRM
        </Link>
        <ChevronRight className="h-4 w-4" />
        <Link href="/crm" className="hover:text-foreground transition-colors">
          Clientes
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="font-medium text-foreground">{company.trading_name}</span>
      </nav>

      {/* Header Profile */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
            <Building2 className="h-8 w-8 text-primary" />
            {company.trading_name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            {company.legal_name && (
              <span className="flex items-center gap-1">
                <Briefcase className="h-4 w-4" />
                {company.legal_name}
              </span>
            )}
            {company.cnpj && (
              <span className="font-mono bg-muted px-2 py-0.5 rounded text-xs">
                CNPJ: {company.cnpj}
              </span>
            )}
            {company.city && company.state && (
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {company.city} - {company.state}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* KPIs Grid */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Oportunidades Totais</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalDeals}</div>
            <p className="text-xs text-muted-foreground mt-1">Registradas histórico</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Valor em Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {formatCurrency(valueInPipeline)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Em negociação ativa</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Contratos Fechados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(wonValue)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{wonDeals.length} negócio(s) ganho(s)</p>
          </CardContent>
        </Card>
      </div>

      {/* Historico Oportunidades Table (Client Component) */}
      <h2 className="text-xl font-semibold tracking-tight text-foreground mt-8 mb-4">
        Histórico de Oportunidades
      </h2>
      
      <ClientDealsTable 
        deals={dealsWithCompany as any} 
        companies={allCompanies || []} 
      />
    </div>
  );
}
