import React, { useState } from 'react'
import {
  LayoutDashboard,
  Route,
  PackageCheck,
  Truck,
  Boxes,
  AlertTriangle,
  Sparkles,
  Receipt,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export type NavTab = 'dashboard' | 'routing' | 'deliveries' | 'fleet' | 'warehouse' | 'ai_copilot' | 'fiscal_acbr'

interface SidebarProps {
  currentTab: NavTab
  onSelectTab: (tab: NavTab) => void
  pendingDeliveriesCount: number
  occurrencesCount: number
  complianceAlertsCount?: number
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  pendingDeliveriesCount,
  occurrencesCount,
  complianceAlertsCount = 0,
}) => {
  const [isHovered, setIsHovered] = useState(false)

  const navItems = [
    {
      id: 'dashboard' as NavTab,
      label: 'Torre de Controle',
      icon: LayoutDashboard,
      description: 'Cockpit operacional e KPIs',
    },
    {
      id: 'ai_copilot' as NavTab,
      label: 'Copiloto IA & Auditoria',
      icon: Sparkles,
      description: 'Chat ativo e medições de risco',
      badge: complianceAlertsCount > 0 ? `${complianceAlertsCount} alertas` : undefined,
      badgeVariant: 'warning' as const,
    },
    {
      id: 'routing' as NavTab,
      label: 'Roteirização & Despacho',
      icon: Route,
      description: 'Montagem de rotas e cubagem',
    },
    {
      id: 'deliveries' as NavTab,
      label: 'Rastreamento & Entregas',
      icon: PackageCheck,
      description: 'Status em rota e comprovante POD',
      badge: pendingDeliveriesCount > 0 ? `${pendingDeliveriesCount}` : undefined,
      badgeVariant: 'secondary' as const,
    },
    {
      id: 'fleet' as NavTab,
      label: 'Frotas & Motoristas',
      icon: Truck,
      description: 'Veículos, manutenções e CNH',
    },
    {
      id: 'warehouse' as NavTab,
      label: 'WMS Leve & Cross-Docking',
      icon: Boxes,
      description: 'Estoque, posições e docas',
    },
    {
      id: 'fiscal_acbr' as NavTab,
      label: 'Fiscal & ACBr API',
      icon: Receipt,
      description: 'NF-e, CT-e, MDF-e e POD SEFAZ',
      badge: 'Sandbox',
      badgeVariant: 'secondary' as const,
    },
  ]

  return (
    <aside
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        'border-r border-border bg-card p-2.5 flex md:flex-col gap-1 shrink-0 transition-[width] duration-300 ease-in-out z-20 overflow-x-hidden',
        'w-full',
        isHovered ? 'md:w-[250px]' : 'md:w-[68px]'
      )}
    >
      {/* Título de Seção na Sidebar */}
      <div className="hidden md:flex items-center h-8 px-2 overflow-hidden">
        {isHovered ? (
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider whitespace-nowrap transition-opacity duration-200">
            Módulos Operacionais
          </span>
        ) : (
          <span className="mx-auto h-1 w-5 rounded-full bg-border" />
        )}
      </div>

      <nav className="flex md:flex-col gap-1 w-full" aria-label="Navegação principal">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = currentTab === item.id

          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              title={!isHovered ? `${item.label} — ${item.description}` : undefined}
              className={cn(
                'flex items-center w-full rounded-xl p-2.5 text-xs font-semibold transition-all text-left cursor-pointer whitespace-nowrap relative group',
                isActive
                  ? 'bg-orange-50 text-orange-950 dark:bg-orange-950/40 dark:text-orange-100 border border-orange-200/90 dark:border-orange-800/70 shadow-xs'
                  : 'text-muted-foreground hover:bg-slate-100 dark:hover:bg-zinc-800/60 hover:text-foreground border border-transparent'
              )}
            >
              {/* Ícone com Dot indicador de alerta quando comprimido */}
              <div className="relative shrink-0 flex items-center justify-center">
                <Icon
                  className={cn(
                    'h-5 w-5 shrink-0 transition-colors',
                    isActive ? 'text-orange-600 dark:text-orange-400' : 'text-muted-foreground group-hover:text-foreground'
                  )}
                />
                {item.badge && !isHovered && (
                  <span
                    className={cn(
                      'absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border-2 border-card',
                      item.badgeVariant === 'warning' ? 'bg-amber-500 animate-pulse' : 'bg-orange-500'
                    )}
                  />
                )}
              </div>

              {/* Informações de Texto e Badge (visíveis apenas quando expandido) */}
              <div
                className={cn(
                  'flex items-center justify-between flex-1 min-w-0 transition-all duration-200 overflow-hidden',
                  isHovered ? 'opacity-100 max-w-[180px] ml-2.5' : 'opacity-0 max-w-0 ml-0 pointer-events-none'
                )}
              >
                <div className="truncate">
                  <span
                    className={cn(
                      'block leading-tight text-xs font-semibold truncate',
                      isActive ? 'text-orange-950 dark:text-orange-100' : 'text-foreground'
                    )}
                  >
                    {item.label}
                  </span>
                  <span
                    className={cn(
                      'block text-[10px] font-normal truncate mt-0.5',
                      isActive ? 'text-orange-800/80 dark:text-orange-300/90' : 'text-muted-foreground'
                    )}
                  >
                    {item.description}
                  </span>
                </div>

                {item.badge && (
                  <span
                    className={cn(
                      'text-[10px] px-2 py-0.5 rounded-full font-bold ml-1.5 shrink-0 border',
                      item.badgeVariant === 'warning'
                        ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-900'
                        : isActive
                        ? 'bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-900/60 dark:text-orange-100 dark:border-orange-700/80'
                        : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700'
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </nav>

      {/* Alerta de Ocorrências no Rodapé */}
      {occurrencesCount > 0 && (
        <div className="hidden md:block mt-auto pt-2">
          {isHovered ? (
            <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/80 dark:bg-amber-950/30 dark:border-amber-900/50 shadow-xs transition-opacity duration-200">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs truncate">
                  <p className="font-bold text-amber-900 dark:text-amber-200 truncate">
                    {occurrencesCount} Ocorrência(s) Ativa(s)
                  </p>
                  <p className="text-[11px] text-amber-800/90 dark:text-amber-400/90 mt-0.5 leading-snug">
                    Verifique na aba de Rastreamento.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div
              onClick={() => onSelectTab('deliveries')}
              title={`${occurrencesCount} ocorrência(s) ativa(s) na entrega`}
              className="h-10 w-10 mx-auto flex items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-600 shadow-xs cursor-pointer hover:bg-amber-100"
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
          )}
        </div>
      )}
    </aside>
  )
}
