import * as z from "zod";

// ─── Roles do Sistema ─────────────────────────────────────────────────────────

export const TEAM_ROLES = ["gestor", "engenharia", "comercial", "financeiro", "almoxarifado", "tecnico"] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];

export const ROLE_LABELS: Record<TeamRole, string> = {
  gestor:       "Gestor",
  engenharia:   "Engenharia",
  comercial:    "Comercial",
  financeiro:   "Financeiro",
  almoxarifado: "Almoxarifado",
  tecnico:      "Técnico de Campo",
};

// ─── Interface: Membro da Equipe ──────────────────────────────────────────────

export interface TeamMember {
  id: string;        // auth.users.id = profiles.id
  full_name: string;
  email: string;
  role: TeamRole;
  phone: string | null;
  status: string;    // 'ativo' | 'inativo'
  created_at: string;
}

// ─── Schema: Criar Membro ─────────────────────────────────────────────────────

export const createMemberSchema = z.object({
  full_name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres."),
  email:     z.string().email("E-mail inválido."),
  password:  z.string().min(8, "Senha temporária deve ter pelo menos 8 caracteres."),
  role:      z.enum(TEAM_ROLES, { error: "Cargo inválido." }),
  phone:     z.string().optional(),
});
export type CreateMemberData = z.infer<typeof createMemberSchema>;

// ─── Schema: Editar Membro ────────────────────────────────────────────────────

export const updateMemberSchema = z.object({
  full_name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres."),
  role:      z.enum(TEAM_ROLES, { error: "Cargo inválido." }),
  phone:     z.string().optional(),
});
export type UpdateMemberData = z.infer<typeof updateMemberSchema>;
