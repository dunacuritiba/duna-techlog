import React from 'react'
import {
  TrendingUp,
  Truck,
  PackageCheck,
  AlertTriangle,
  Clock,
  DollarSign,
  Fuel,
  ArrowUpRight,
  ShieldAlert,
  Boxes,
  PlusCircle,
  Sparkles,
  ShieldCheck,
  UserCheck,
  BarChart3,
  Calendar,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { StatCard } from '@/components/ui/stat-card'
import { PageHeader } from '@/components/ui/page-header'
import { formatCurrency } from '@/lib/utils'
import { Vehicle, Delivery, RouteDispatch, WarehouseLocation, GroqAuditReport } from '@/types/logistics'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'

interface DashboardModuleProps {
  vehicles: Vehicle[]
  deliveries: Delivery[]
  routes: RouteDispatch[]
  warehouseLocations: WarehouseLocation[]
  onNavigate: (tab: 'routing' | 'deliveries' | 'fleet' | 'warehouse') => void
  onOpenNewDispatch: () => void
  onOpenGroqModal?: () => void
  auditReport?: GroqAuditReport | null
}

export const DashboardModule: React.FC<DashboardModuleProps> = ({
  vehicles,
  deliveries,
  routes,
  warehouseLocations,
  onNavigate,
  onOpenNewDispatch,
  onOpenGroqModal,
  auditReport,
}) => {
  // Cálculos de KPIs
  const totalVehicles = vehicles.length
  const vehiclesInRoute = vehicles.filter((v) => v.status === 'em_rota').length
  const vehiclesAvailable = vehicles.filter((v) => v.status === 'disponivel').length
  const vehiclesMaintenance = vehicles.filter((v) => v.status === 'manutencao').length

  const totalDeliveries = deliveries.length
  const deliveredCount = deliveries.filter((d) => d.status === 'entregue').length
  const inTransitCount = deliveries.filter((d) => d.status === 'em_transito').length
  const pendingCount = deliveries.filter((d) => d.status === 'pendente').length
  const occurrencesCount = deliveries.filter((d) => d.status === 'ocorrencia').length

  const totalFreightRevenue = deliveries.reduce((acc, d) => acc + d.freightValue, 0)

  // Taxa de ocupação calculada dos veículos em rota
  const activeRoutes = routes.filter((r) => r.status === 'em_rota')
  const avgOccupancyRate =
    activeRoutes.length > 0
      ? Math.round(
          (activeRoutes.reduce((acc, r) => acc + (r.totalWeightKg / r.maxWeightCapacityKg) * 100, 0) /
            activeRoutes.length)
        )
      : 76

  // Dados para gráficos
  const regionData = [
    { name: 'SP Centro-Oeste', entregas: 18, pendentes: 2, valor: 4200 },
    { name: 'Grande SP (ABC)', entregas: 12, pendentes: 4, valor: 3100 },
    { name: 'RMC (Campinas)', entregas: 9, pendentes: 1, valor: 2850 },
    { name: 'Vale Paraíba', entregas: 6, pendentes: 0, valor: 1980 },
  ]

  const fleetStatusData = [
    { name: 'Em Rota', value: vehiclesInRoute, color: '#3b82f6' },
    { name: 'Disponível', value: vehiclesAvailable, color: '#10b981' },
    { name: 'Manutenção', value: vehiclesMaintenance, color: '#f59e0b' },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header no Padrão Untitled UI */}
      <PageHeader
        badge={
          <Badge variant="default" withDot>
            Operação em Tempo Real • Cajamar / SP
          </Badge>
        }
        title="Torre de Controle Operacional"
        description="Monitoramento executivo de OTIF, capacidade cúbica/peso da frota, faturamento e custos médios de transporte."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigate('warehouse')}
              className="gap-1.5"
            >
              <Boxes className="h-4 w-4" />
              Entrada WMS / NF-e
            </Button>
            <Button
              size="sm"
              onClick={onOpenNewDispatch}
              className="gap-1.5 shadow-xs"
            >
              <PlusCircle className="h-4 w-4" />
              Nova Roteirização
            </Button>
          </>
        }
      />

      {/* Grid de 4 StatCards no Padrão Untitled UI */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1: OTIF */}
        <StatCard
          title="Pontualidade (OTIF)"
          value="96.4%"
          trend={{
            value: "+1.8%",
            isPositive: true,
            label: "vs. meta semanal (95%)",
          }}
          icon={<TrendingUp className="h-4 w-4 text-emerald-600" />}
          progress={{
            value: 96.4,
            label: "Conformidade de Prazo",
            colorClass: "bg-emerald-500",
          }}
        />

        {/* KPI 2: Taxa de Ocupação da Frota */}
        <StatCard
          title="Ocupação da Frota"
          value={`${avgOccupancyRate}%`}
          subtitle={`${vehiclesInRoute} de ${totalVehicles} veículos operando hoje`}
          icon={<Truck className="h-4 w-4 text-primary" />}
          progress={{
            value: avgOccupancyRate,
            label: "Aproveitamento Peso/Volume (Alvo: 80%)",
            colorClass: "bg-orange-500",
          }}
        />

        {/* KPI 3: Custo Médio por KM */}
        <StatCard
          title="Custo Médio / Km"
          value="R$ 4,12"
          subtitle="Diesel R$ 3,18 + Manutenção R$ 0,94"
          icon={<Fuel className="h-4 w-4 text-amber-600" />}
          progress={{
            value: 72,
            label: `Receita hoje: ${formatCurrency(totalFreightRevenue)}`,
            colorClass: "bg-amber-500",
          }}
        />

        {/* KPI 4: Status do Despacho Diário */}
        <StatCard
          title="Entregas no Dia"
          value={`${deliveredCount} / ${totalDeliveries}`}
          subtitle={`${inTransitCount} em trânsito • ${occurrencesCount > 0 ? `${occurrencesCount} ocorrência` : 'Sem pendências'}`}
          icon={<PackageCheck className="h-4 w-4 text-purple-600" />}
          progress={{
            value: (deliveredCount / totalDeliveries) * 100,
            label: "Progresso Diário",
            colorClass: "bg-purple-600",
          }}
        />
      </div>

      {/* Destaque: Auditoria de Vencimentos & Documentação (Groq IA) */}
      {auditReport && (
        <Card className="border-orange-200/80 dark:border-orange-950 bg-gradient-to-r from-orange-50/40 via-card to-purple-50/20 shadow-sm">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="h-5 w-5 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-foreground">
                      Auditoria de Documentação & Risco (Groq IA)
                    </h3>
                    <Badge
                      variant={
                        auditReport.overallRiskLevel === 'critico'
                          ? 'destructive'
                          : auditReport.overallRiskLevel === 'moderado'
                          ? 'warning'
                          : 'success'
                      }
                      className="text-[10px] uppercase font-bold"
                    >
                      {auditReport.overallRiskLevel}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground max-w-2xl">
                    {auditReport.summary}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {auditReport.alerts.slice(0, 3).map((alert) => (
                      <span
                        key={alert.id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-background border shadow-xs"
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            alert.severity === 'critico' ? 'bg-destructive' : 'bg-amber-500'
                          }`}
                        />
                        <span className="text-foreground font-semibold">{alert.targetName}:</span>{' '}
                        <span className="text-muted-foreground truncate max-w-[180px] sm:max-w-[240px]">
                          {alert.title}
                        </span>
                      </span>
                    ))}
                    {auditReport.alerts.length > 3 && (
                      <span className="text-[11px] text-muted-foreground self-center">
                        +{auditReport.alerts.length - 3} outros alertas
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0">
                <div className="text-right hidden sm:block">
                  <span className="text-[11px] text-muted-foreground block">Índice Conformidade</span>
                  <span className="text-lg font-bold text-foreground">
                    {auditReport.overallScore}/100
                  </span>
                </div>
                <Button
                  size="sm"
                  onClick={onOpenGroqModal}
                  className="gap-1.5 text-xs font-semibold shadow"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Ver Auditoria Completa
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Gráficos de Operações */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Gráfico 1: Volume por Região de Rota */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">
                  Carga e Entregas por Região Operacional
                </CardTitle>
                <CardDescription>
                  Volume de entregas realizadas e faturamento estimado por setor
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => onNavigate('routing')}>
                Ver Roteirização
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={regionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" fontSize={11} stroke="#888888" tickLine={false} />
                  <YAxis fontSize={11} stroke="#888888" tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="entregas" name="Entregas Concluídas" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pendentes" name="Pendentes / Em Rota" fill="#93c5fd" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Gráfico 2: Disponibilidade da Frota */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Status da Frota</CardTitle>
                <CardDescription>Disponibilidade dos veículos ativos</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => onNavigate('fleet')}>
                Ver Frotas
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[180px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                  <Pie
                    data={fleetStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={68}
                    paddingAngle={4}
                    dataKey="value"
                    isAnimationActive={false}
                  >
                    {fleetStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t text-center">
              <div>
                <p className="text-xs text-muted-foreground">Em Rota</p>
                <p className="text-base font-bold text-blue-600">{vehiclesInRoute}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Disponível</p>
                <p className="text-base font-bold text-emerald-600">{vehiclesAvailable}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Oficina</p>
                <p className="text-base font-bold text-amber-600">{vehiclesMaintenance}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Painel Duplo: Rotas em Trânsito & Alertas de Ocorrências */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Rotas Ativas em Tempo Real */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Despachos & Rotas em Curso</CardTitle>
                <CardDescription>Acompanhamento de paradas e motoristas</CardDescription>
              </div>
              <Badge variant="outline">{routes.length} rotas programadas</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {routes.map((route) => {
              const occupancy = Math.round((route.totalWeightKg / route.maxWeightCapacityKg) * 100)
              return (
                <div
                  key={route.id}
                  className="p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="info" className="font-mono text-[11px]">
                        {route.code}
                      </Badge>
                      <span className="text-xs font-semibold text-foreground">
                        {route.vehiclePlate} ({route.vehicleType})
                      </span>
                    </div>
                    <Badge variant={route.status === 'em_rota' ? 'success' : 'secondary'}>
                      {route.status === 'em_rota' ? 'Em Rota' : route.status}
                    </Badge>
                  </div>

                  <p className="text-xs text-muted-foreground mt-1">
                    Motorista: <strong className="text-foreground">{route.driverName}</strong> • {route.region}
                  </p>

                  <div className="grid grid-cols-2 gap-4 mt-3 text-xs">
                    <div>
                      <div className="flex justify-between text-muted-foreground mb-1">
                        <span>Paradas Realizadas</span>
                        <span className="font-medium text-foreground">
                          {route.completedStops} / {route.totalStops}
                        </span>
                      </div>
                      <Progress
                        value={(route.completedStops / route.totalStops) * 100}
                        indicatorClassName="bg-primary"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-muted-foreground mb-1">
                        <span>Capacidade Peso ({occupancy}%)</span>
                        <span className="font-medium text-foreground">
                          {route.totalWeightKg} kg
                        </span>
                      </div>
                      <Progress
                        value={occupancy}
                        indicatorClassName={occupancy > 90 ? 'bg-amber-500' : 'bg-blue-500'}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* Ocorrências & Ações de Contingência */}
        <Card className="border-amber-200/60 dark:border-amber-900/40">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                <div>
                  <CardTitle className="text-base font-semibold">Ocorrências & Alertas</CardTitle>
                  <CardDescription>Exigem resolução para reentrega ou devolução</CardDescription>
                </div>
              </div>
              <Badge variant="warning">{occurrencesCount} pendências</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {deliveries
              .filter((d) => d.status === 'ocorrencia')
              .map((d) => (
                <div
                  key={d.id}
                  className="p-3 rounded-lg border border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-900/50"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-amber-900 dark:text-amber-200">
                      {d.invoiceNumber}
                    </span>
                    <Badge variant="destructive" className="text-[10px]">
                      Aguardando Tratativa
                    </Badge>
                  </div>
                  <p className="text-xs font-medium text-foreground mt-1">{d.recipientName}</p>
                  <p className="text-xs text-muted-foreground">{d.address} - {d.city}/{d.state}</p>
                  <div className="mt-2 text-xs p-2 rounded bg-amber-100/70 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200">
                    <strong>Motivo:</strong> {d.occurrenceReason}
                  </div>
                  <div className="flex justify-end gap-2 mt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs bg-white dark:bg-card"
                      onClick={() => onNavigate('deliveries')}
                    >
                      Ver no Rastreamento
                    </Button>
                  </div>
                </div>
              ))}

            {/* Alerta de Manutenção de Frota */}
            {vehicles
              .filter((v) => v.nextMaintenanceKm - v.odometerKm <= 2000)
              .map((v) => (
                <div
                  key={v.id}
                  className="p-3 rounded-lg border border-orange-200/80 bg-orange-50/40 dark:bg-orange-950/20 dark:border-orange-900/50 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-orange-950 dark:text-orange-200">
                      Manutenção Preventiva Próxima
                    </span>
                    <span className="text-[11px] font-mono font-bold text-foreground">
                      {v.plate} ({v.model})
                    </span>
                  </div>
                  <p className="text-muted-foreground mt-1">
                    Faltam <strong>{v.nextMaintenanceKm - v.odometerKm} km</strong> para a revisão programada de {v.nextMaintenanceKm} km.
                  </p>
                </div>
              ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
