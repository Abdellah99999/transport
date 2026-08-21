"use client"

import type { ReactNode } from "react"
import { LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from "@/components/theme-toggle"

interface DashboardHeaderProps {
  /** Icône affichée dans la pastille de gauche (ex: <Building2 className="w-6 h-6" />) */
  icon: ReactNode
  /** Titre principal (nom de l'agence, "Tizla Delivery", etc.) */
  title: string
  /** Sous-titre optionnel affiché sous le titre (ville, rôle...) */
  subtitle?: string
  /** Nom affiché à droite (utilisateur connecté) */
  userName?: string
  /** Rôle affiché sous le nom de l'utilisateur */
  userRole?: string
  /** Actions supplémentaires affichées avant le bouton de déconnexion (ex: cloche de notifications) */
  extraActions?: ReactNode
  onLogout: () => void
}

// Header standard utilisé par tous les dashboards (agence, livreur, transporteur,
// client, admin). Avant, chaque page réimplémentait son propre header avec des
// couleurs de fond différentes (slate-50 / gray-50 / slate-900 forcé en dark),
// des notifications non brandées (bg-blue-500 au lieu de bg-tizla-blue), et un
// ThemeToggle parfois présent sur une page qui ne réagit même pas au dark mode.
// Centraliser ici garantit que toute la plateforme partage le même langage visuel.
export function DashboardHeader({
  icon,
  title,
  subtitle,
  userName,
  userRole,
  extraActions,
  onLogout,
}: DashboardHeaderProps) {
  return (
    <header className="bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 py-4 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-4 min-w-0">
        <div className="w-10 h-10 shrink-0 bg-tizla-blue rounded-lg flex items-center justify-center text-white">
          {icon}
        </div>
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white truncate">{title}</h1>
          {subtitle && (
            <Badge variant="outline" className="text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700">
              {subtitle}
            </Badge>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <ThemeToggle />
        {extraActions}
        {(userName || userRole) && (
          <div className="text-right hidden sm:block">
            {userName && <p className="text-sm font-semibold text-slate-900 dark:text-white">{userName}</p>}
            {userRole && <p className="text-xs text-slate-500 dark:text-slate-400">{userRole}</p>}
          </div>
        )}
        <Button variant="ghost" size="icon" onClick={onLogout} aria-label="Se déconnecter">
          <LogOut className="w-5 h-5 text-slate-400 dark:text-slate-500" />
        </Button>
      </div>
    </header>
  )
}

// Bandeau de notification transitoire, standardisé sur la couleur de marque
// (auparavant bg-blue-500 en dur sur la page transporteur, différent du reste).
export function DashboardToast({ message }: { message: string }) {
  if (!message) return null
  return (
    <div className="fixed top-4 right-4 z-50 bg-tizla-blue text-white px-4 py-2 rounded-lg shadow-lg">
      {message}
    </div>
  )
}
