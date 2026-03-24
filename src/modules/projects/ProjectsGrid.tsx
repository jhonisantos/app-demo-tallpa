"use client";

import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Building2, Calendar, FolderOpen, ArrowRight } from "lucide-react";

import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Project, ProjectStatus } from "@/modules/projects/schemas";

/**
 * Interface estendida baseada no JOIN da Página Mãe
 */
export interface ProjectWithCompany extends Project {
  companies: { trading_name: string } | null;
}

interface ProjectsGridProps {
  projects: ProjectWithCompany[];
}

const STATUS_CONFIG: Record<ProjectStatus, { label: string; color: string }> = {
  draft:     { label: "Rascunho",  color: "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300" },
  active:    { label: "Ativa",     color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-400" },
  on_hold:   { label: "Em Pausa",  color: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-400" },
  completed: { label: "Concluída", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-400" },
  canceled:  { label: "Cancelada", color: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-400" },
};

export default function ProjectsGrid({ projects }: ProjectsGridProps) {
  if (projects.length === 0) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center rounded-lg border border-dashed text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <FolderOpen className="h-6 w-6 text-muted-foreground" />
        </div>
        <h3 className="mt-4 text-lg font-semibold text-foreground">Nenhuma Obra Ativa</h3>
        <p className="mt-2 text-sm text-muted-foreground max-w-[400px]">
          As Obras são geradas automaticamente quando um Contrato é Fechado no Funil de Vendas (CRM).
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {projects.map((project) => (
        <Link
          key={project.id}
          href={`/obras/${project.id}`}
          className="block group"
        >
          <Card className="relative overflow-hidden flex flex-col h-full cursor-pointer hover:border-primary/40 hover:shadow-md transition-all">
            <CardHeader className="pb-3 border-b space-y-0 relative">
              {/* Barra de acento lateral */}
              <div className="absolute top-0 left-0 w-1 h-full bg-primary" />

              <div className="flex justify-between items-start">
                <Badge variant="secondary" className={STATUS_CONFIG[project.status].color}>
                  {STATUS_CONFIG[project.status].label}
                </Badge>
                <ArrowRight
                  size={18}
                  className="text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-hover:text-primary"
                />
              </div>

              <CardTitle className="mt-4 text-lg font-bold line-clamp-2">
                {project.name}
              </CardTitle>
            </CardHeader>

            <CardContent className="flex-1 py-4 space-y-3">
              <div className="flex items-center text-sm">
                <Building2 className="mr-2 h-4 w-4 text-muted-foreground shrink-0" />
                <span className="truncate text-foreground font-medium">
                  {project.companies?.trading_name || "Cliente Desconhecido"}
                </span>
              </div>

              {(project.start_date || project.end_date) && (
                <div className="flex items-center text-sm">
                  <Calendar className="mr-2 h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-muted-foreground text-xs">
                    {project.start_date ? format(new Date(project.start_date), "PP", { locale: ptBR }) : "A definir"}
                    {" → "}
                    {project.end_date ? format(new Date(project.end_date), "PP", { locale: ptBR }) : "A definir"}
                  </span>
                </div>
              )}
            </CardContent>

            <CardFooter className="pt-2 pb-4 px-6 border-t bg-muted/20">
              <span className="text-xs text-muted-foreground">
                Criado em: {format(new Date(project.created_at), "dd/MM/yyyy")}
              </span>
            </CardFooter>
          </Card>
        </Link>
      ))}
    </div>
  );
}
