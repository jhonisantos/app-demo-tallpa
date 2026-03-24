/**
 * Definição das colunas da tabela de empresas (CRM)
 * Schema real: trading_name, legal_name, cnpj, email, phone, ...
 */

export interface Company {
  id: string;
  trading_name: string;
  legal_name: string | null;
  cnpj: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  notes: string | null;
  created_at: string;
}

export const companyColumns = [
  { key: "trading_name" as const, label: "Nome Fantasia" },
  { key: "cnpj" as const, label: "CNPJ" },
  { key: "email" as const, label: "E-mail" },
  { key: "phone" as const, label: "Telefone" },
] as const;
