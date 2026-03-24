import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { type Company } from "@/modules/crm/columns";
import { type Deal } from "@/modules/crm/PipelineBoard";
import CRMTabs from "@/modules/crm/CRMTabs";
import CompaniesTable from "@/modules/crm/CompaniesTable";

export default async function CRMPage() {
  const supabase = await createClient();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  if (!["gestor", "comercial", "admin"].includes(profile?.role ?? "")) redirect("/");

  // Fetch companies
  const { data: companies, error: companiesError } = await supabase
    .from("companies")
    .select(
      "id, trading_name, legal_name, cnpj, email, phone, city, state, created_at"
    )
    .order("created_at", { ascending: false });

  // Fetch deals with company name and existence of connected projects (Handoff duplicate prevention)
  const { data: deals } = await supabase
    .from("deals")
    .select("id, title, value, stage, expected_close_date, notes, company_id, companies(trading_name), projects(id)")
    .order("created_at", { ascending: false });

  // Company options for dropdown
  const companyOptions = (companies ?? []).map((c) => ({
    id: c.id,
    trading_name: c.trading_name,
  }));

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-secondary">
          CRM
        </h1>
        <p className="text-sm text-muted-foreground">
          Gerencie clientes e oportunidades de venda
        </p>
      </div>

      {/* Tabs */}
      <CRMTabs
        companiesContent={
          <CompaniesTable
            companies={(companies as Company[]) ?? null}
            error={!!companiesError}
          />
        }
        deals={(deals as unknown as Deal[]) ?? []}
        companies={companyOptions}
      />
    </div>
  );
}
