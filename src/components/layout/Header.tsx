import React, { useState, useEffect, useRef } from 'react'
import {
  Truck,
  Bell,
  Search,
  Moon,
  Sun,
  Building2,
  Sparkles,
  X,
  Package,
  User,
  Route,
  Receipt,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Delivery, Vehicle, RouteDispatch, Driver } from '@/types/logistics'
import { NavTab } from '@/components/layout/Sidebar'

interface HeaderProps {
  darkMode: boolean
  setDarkMode: (val: boolean) => void
  onOpenSearch?: () => void
  occurrencesCount: number
  onOpenGroqModal: () => void
  complianceAlertsCount?: number
  deliveries?: Delivery[]
  vehicles?: Vehicle[]
  routes?: RouteDispatch[]
  drivers?: Driver[]
  onOpenTrackingModal?: (delivery: Delivery) => void
  onNavigateTab?: (tab: NavTab) => void
}

export const Header: React.FC<HeaderProps> = ({
  darkMode,
  setDarkMode,
  occurrencesCount,
  onOpenGroqModal,
  complianceAlertsCount = 0,
  deliveries = [],
  vehicles = [],
  routes = [],
  drivers = [],
  onOpenTrackingModal,
  onNavigateTab,
}) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const searchContainerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Atalho de teclado (⌘K / Ctrl+K e Esc)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
        setIsSearchOpen(true)
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false)
        searchInputRef.current?.blur()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Fechar ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const query = searchQuery.toLowerCase().trim()

  const matchingDeliveries = query
    ? deliveries
        .filter(
          (d) =>
            d.invoiceNumber.toLowerCase().includes(query) ||
            d.trackingCode.toLowerCase().includes(query) ||
            d.recipientName.toLowerCase().includes(query) ||
            d.city.toLowerCase().includes(query)
        )
        .slice(0, 4)
    : []

  const matchingVehicles = query
    ? vehicles
        .filter(
          (v) =>
            v.plate.toLowerCase().includes(query) ||
            v.model.toLowerCase().includes(query) ||
            v.brand.toLowerCase().includes(query)
        )
        .slice(0, 3)
    : []

  const matchingRoutes = query
    ? routes
        .filter(
          (r) =>
            r.code.toLowerCase().includes(query) ||
            r.title.toLowerCase().includes(query) ||
            r.region.toLowerCase().includes(query) ||
            r.driverName.toLowerCase().includes(query)
        )
        .slice(0, 3)
    : []

  const matchingDrivers = query
    ? drivers
        .filter(
          (dr) =>
            dr.name.toLowerCase().includes(query) ||
            dr.phone.includes(query) ||
            dr.cnhCategory.toLowerCase().includes(query)
        )
        .slice(0, 3)
    : []

  const totalResults =
    matchingDeliveries.length +
    matchingVehicles.length +
    matchingRoutes.length +
    matchingDrivers.length

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[#2d2d2a] bg-[#1d1d1b] px-4 md:px-6 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-11 items-center justify-center rounded-xl bg-[#282825] px-2.5 py-1 shadow-xs border border-[#3d3d39] shrink-0">
          <img src="/logo.webp" alt="DUNA-techlog Logo" className="h-8 max-w-[120px] w-auto object-contain" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-bold tracking-tight text-white">
              <span>DUNA</span><span className="text-orange-500 font-extrabold">-techlog</span>
            </h1>
            <Badge variant="outline" size="sm" className="font-mono text-[10px] tracking-wide border-orange-500/40 bg-orange-500/15 text-orange-400">
              TMS & WMS
            </Badge>
          </div>
          <p className="text-[11px] text-gray-400 hidden sm:block">
            Gestão Integrada de Frotas, Roteirização e Armazém
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        {/* Barra de Busca Rápida Ativa Untitled UI */}
        <div ref={searchContainerRef} className="relative">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#383835] bg-[#282825] shadow-xs text-xs text-gray-300 w-44 sm:w-64 md:w-80 hover:border-[#4d4d48] focus-within:border-orange-500/80 focus-within:ring-2 focus-within:ring-orange-500/20 transition-all">
            <Search className="h-3.5 w-3.5 text-gray-400 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Buscar NF-e, placa, rota..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setIsSearchOpen(true)
              }}
              onFocus={() => setIsSearchOpen(true)}
              className="bg-transparent text-xs text-gray-100 placeholder:text-gray-400 focus:outline-none w-full"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  searchInputRef.current?.focus()
                }}
                className="text-gray-400 hover:text-white p-0.5"
                title="Limpar busca"
              >
                <X className="h-3 w-3" />
              </button>
            ) : (
              <kbd className="pointer-events-none hidden sm:inline-flex h-5 select-none items-center gap-0.5 rounded border border-[#484844] bg-[#333330] px-1.5 font-mono text-[10px] font-semibold text-gray-300">
                ⌘K
              </kbd>
            )}
          </div>

          {/* Menu Suspenso de Resultados da Busca */}
          {isSearchOpen && searchQuery.trim().length > 0 && (
            <div className="absolute top-full right-0 mt-1.5 w-80 sm:w-96 rounded-xl border border-[#383835] bg-[#1d1d1b] shadow-2xl p-2 z-50 max-h-[75vh] overflow-y-auto space-y-2 text-xs">
              {totalResults === 0 ? (
                <div className="p-4 text-center text-gray-400">
                  <p className="font-semibold text-gray-300">Nenhum resultado</p>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Não encontramos registros para "{searchQuery}".
                  </p>
                </div>
              ) : (
                <>
                  {/* Cargas e Entregas */}
                  {matchingDeliveries.length > 0 && (
                    <div className="space-y-1">
                      <div className="px-2 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Package className="h-3 w-3 text-orange-400" />
                        <span>Entregas & Cargas ({matchingDeliveries.length})</span>
                      </div>
                      {matchingDeliveries.map((delivery) => (
                        <div
                          key={delivery.id}
                          onClick={() => {
                            onOpenTrackingModal?.(delivery)
                            setIsSearchOpen(false)
                            setSearchQuery('')
                          }}
                          className="p-2 rounded-lg hover:bg-[#282825] cursor-pointer flex items-center justify-between transition-colors border border-transparent hover:border-[#383835]"
                        >
                          <div className="truncate pr-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-white text-xs">
                                {delivery.invoiceNumber}
                              </span>
                              <span className="font-mono text-[10px] text-gray-400">
                                {delivery.trackingCode}
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-300 truncate mt-0.5">
                              {delivery.recipientName} • {delivery.city}
                            </p>
                          </div>
                          <Badge
                            variant={
                              delivery.status === 'entregue'
                                ? 'success'
                                : delivery.status === 'em_transito'
                                ? 'warning'
                                : delivery.status === 'ocorrencia'
                                ? 'destructive'
                                : 'secondary'
                            }
                            size="sm"
                            className="shrink-0 text-[10px]"
                          >
                            {delivery.status.toUpperCase()}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Veículos */}
                  {matchingVehicles.length > 0 && (
                    <div className="space-y-1 border-t border-[#2d2d2a] pt-1.5">
                      <div className="px-2 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Truck className="h-3 w-3 text-orange-400" />
                        <span>Veículos da Frota ({matchingVehicles.length})</span>
                      </div>
                      {matchingVehicles.map((vehicle) => (
                        <div
                          key={vehicle.id}
                          onClick={() => {
                            onNavigateTab?.('fleet')
                            setIsSearchOpen(false)
                            setSearchQuery('')
                          }}
                          className="p-2 rounded-lg hover:bg-[#282825] cursor-pointer flex items-center justify-between transition-colors border border-transparent hover:border-[#383835]"
                        >
                          <div>
                            <span className="font-mono font-bold text-orange-400 text-xs">
                              {vehicle.plate}
                            </span>
                            <span className="text-gray-300 text-xs ml-2">
                              {vehicle.brand} {vehicle.model}
                            </span>
                          </div>
                          <Badge variant="outline" size="sm" className="text-[10px] border-[#484844] text-gray-300">
                            {vehicle.type}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Rotas */}
                  {matchingRoutes.length > 0 && (
                    <div className="space-y-1 border-t border-[#2d2d2a] pt-1.5">
                      <div className="px-2 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Route className="h-3 w-3 text-orange-400" />
                        <span>Rotas de Despacho ({matchingRoutes.length})</span>
                      </div>
                      {matchingRoutes.map((route) => (
                        <div
                          key={route.id}
                          onClick={() => {
                            onNavigateTab?.('routing')
                            setIsSearchOpen(false)
                            setSearchQuery('')
                          }}
                          className="p-2 rounded-lg hover:bg-[#282825] cursor-pointer flex items-center justify-between transition-colors border border-transparent hover:border-[#383835]"
                        >
                          <div className="truncate pr-2">
                            <span className="font-mono font-bold text-white text-xs">
                              {route.code}
                            </span>
                            <span className="text-gray-300 text-xs ml-2 truncate">
                              {route.title}
                            </span>
                          </div>
                          <span className="text-[10px] text-gray-400 shrink-0">
                            {route.driverName}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Motoristas */}
                  {matchingDrivers.length > 0 && (
                    <div className="space-y-1 border-t border-[#2d2d2a] pt-1.5">
                      <div className="px-2 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                        <User className="h-3 w-3 text-orange-400" />
                        <span>Motoristas ({matchingDrivers.length})</span>
                      </div>
                      {matchingDrivers.map((driver) => (
                        <div
                          key={driver.id}
                          onClick={() => {
                            onNavigateTab?.('fleet')
                            setIsSearchOpen(false)
                            setSearchQuery('')
                          }}
                          className="p-2 rounded-lg hover:bg-[#282825] cursor-pointer flex items-center justify-between transition-colors border border-transparent hover:border-[#383835]"
                        >
                          <div>
                            <span className="font-semibold text-white text-xs">
                              {driver.name}
                            </span>
                            <span className="text-gray-400 text-xs ml-2">
                              {driver.phone}
                            </span>
                          </div>
                          <Badge variant="outline" size="sm" className="text-[10px] border-[#484844] text-orange-400 font-mono">
                            CNH {driver.cnhCategory}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Filial / Unidade Operacional */}
        <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#383835] bg-[#282825] text-xs font-medium text-gray-300">
          <Building2 className="h-3.5 w-3.5 text-orange-400" />
          <span>CD Principal • Cajamar - SP</span>
        </div>

        {/* Botão de Auditoria IA (Groq) */}
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenGroqModal}
          className="h-9 gap-1.5 text-xs font-semibold border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 shadow-xs hover:text-amber-200"
          title="Auditoria de Documentação e Risco com Groq"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
          <span className="hidden sm:inline">Auditoria IA (Groq)</span>
          {complianceAlertsCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white font-bold text-[10px]">
              {complianceAlertsCount}
            </span>
          )}
        </Button>

        {/* Botão de ACBr Fiscal */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => onNavigateTab?.('fiscal_acbr')}
          className="h-9 gap-1.5 text-xs font-semibold border-orange-500/40 bg-orange-500/10 hover:bg-orange-500/20 text-orange-300 shadow-xs hover:text-orange-200"
          title="Gestão Fiscal e NF-e/CT-e com ACBr API Sandbox"
        >
          <Receipt className="h-3.5 w-3.5 text-orange-400" />
          <span className="hidden sm:inline">ACBr Fiscal</span>
          <span className="px-1.5 py-0.2 rounded-full bg-orange-600/60 text-orange-200 font-bold text-[10px]">
            Sandbox
          </span>
        </Button>

        {/* Notificações / Ocorrências ativas */}
        <div className="relative">
          <Button
            variant="outline"
            size="icon"
            className="relative h-9 w-9 rounded-lg border-[#383835] bg-[#282825] hover:bg-[#333330] text-gray-300 hover:text-white"
            title="Ocorrências em aberto"
          >
            <Bell className="h-4 w-4" />
            {occurrencesCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white shadow-xs">
                {occurrencesCount}
              </span>
            )}
          </Button>
        </div>

        {/* Toggle Dark Mode */}
        <Button
          variant="outline"
          size="icon"
          onClick={() => setDarkMode(!darkMode)}
          className="h-9 w-9 rounded-lg border-[#383835] bg-[#282825] hover:bg-[#333330] text-gray-300 hover:text-white"
          title={darkMode ? "Mudar para Tema Claro" : "Mudar para Tema Escuro"}
        >
          {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-gray-300" />}
        </Button>

        {/* Usuário Operacional */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-[#333330]">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500/20 border border-orange-500/40 text-orange-400 font-bold text-xs shadow-xs">
            OP
          </div>
          <div className="hidden md:block text-left text-xs">
            <p className="font-semibold text-white leading-tight">Coord. Logística</p>
            <p className="text-gray-400 text-[10px]">Turno Diurno</p>
          </div>
        </div>
      </div>
    </header>
  )
}
