import type { ServiceOrderStatus } from "@/modules/fsm/schemas";
import type { SchedulingStatus } from "@/modules/agenda/schemas";

// ─── Interface de Leitura — OS do Técnico Mobile ──────────────────────────────

export interface ServiceOrderMobile {
  id: string;
  os_number: number;
  title: string;
  description: string | null;
  status: ServiceOrderStatus;
  scheduling_status: SchedulingStatus | null;
  scheduled_at: string | null;
  scheduled_end: string | null;
  completed_at: string | null;
  project_phases: { name: string } | null;
  companies: { trading_name: string } | null;
}
