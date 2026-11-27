import React, { useState } from 'react'
import {
  Truck,
  UserCheck,
  Wrench,
  Gauge,
  Calendar,
  Phone,
  Plus,
  AlertCircle,
  CheckCircle2,
  Filter,
  Search,
  Sparkles,
  FileCheck,
  ShieldAlert,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { PageHeader } from '@/components/ui/page-header'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Vehicle, Driver, VehicleStatus } from '@/types/logistics'
import { formatWeight, formatVolume } from '@/lib/utils'

interface FleetModuleProps {
  vehicles: Vehicle[]
  drivers: Driver[]
  onUpdateVehicleStatus: (vehicleId: string, status: VehicleStatus) => void
  onOpenNewVehicleModal: () => void
  onOpenGroqModal?: () => void
}

export const FleetModule: React.FC<FleetModuleProps> = ({
  vehicles,
  drivers,
  onUpdateVehicleStatus,
  onOpenNewVehicleModal,
  onOpenGroqModal,
}) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<string>('todos')

  const filteredVehicles = vehicles.filter((v) => {
    const matchesSearch =
      v.plate.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.brand.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = filterType === 'todos' || v.type === filterType
    return matchesSearch && matchesType
  })

  return (
    <div className="space-y-6">
      {/* Page Header no Padrão Untitled UI */}
      <PageHeader
        badge={
          <Badge variant="info" withDot>
            Frota Própria & Agregados
          </Badge>
        }
        title="Gestão de Frota & Motoristas"
        description="Controle de capacidades técnicas, revisões periódicas, conformidade de CNH, toxicológico e RNTRC/ANTT."
        actions={
          <>
            {onOpenGroqModal && (
              <Button
                variant="outline"
                size="sm"
                onClick={onOpenGroqModal}
                className="gap-2 border-amber-200 dark:border-amber-900 bg-amber-50/50 hover:bg-amber-100/50 text-amber-950 dark:text-amber-200 font-semibold text-xs"
              >
                <Sparkles className="h-4 w-4 text-amber-500 animate-pulse" />
                Auditoria IA (Groq)
              </Button>
            )}
            <Button size="sm" onClick={onOpenNewVehicleModal} className="gap-2 shadow-xs">
              <Plus className="h-4 w-4" />
              Cadastrar Veículo
            </Button>
          </>
        }
      />

      <Tabs defaultValue="veiculos" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="veiculos" className="gap-2">
            <Truck className="h-4 w-4" />
            Veículos ({vehicles.length})
          </TabsTrigger>
          <TabsTrigger value="motoristas" className="gap-2">
            <UserCheck className="h-4 w-4" />
            Motoristas ({drivers.length})
          </TabsTrigger>
        </TabsList>

        {/* ABA: VEÍCULOS */}
        <TabsContent value="veiculos" className="space-y-4 pt-4">
          {/* Barra de Filtros */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por placa, modelo ou montadora..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <select
                aria-label="Filtrar veículos por categoria"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="todos">Todos os Tipos</option>
                <option value="Fiorino / Van">Fiorino / Van</option>
                <option value="VUC (3/4)">VUC (3/4)</option>
                <option value="Toco">Toco</option>
                <option value="Truck">Truck</option>
                <option value="Carreta">Carreta</option>
              </select>
            </div>
          </div>

          {/* Grid de Cards dos Veículos */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredVehicles.map((vehicle) => {
              const kmToMaintenance = vehicle.nextMaintenanceKm - vehicle.odometerKm
              const isMaintenanceClose = kmToMaintenance <= 2000
              const weightOccupancy =
                vehicle.maxWeightKg > 0
                  ? Math.round((vehicle.currentLoadKg / vehicle.maxWeightKg) * 100)
                  : 0
              const volumeOccupancy =
                vehicle.maxVolumeM3 > 0
                  ? Math.round((vehicle.currentLoadM3 / vehicle.maxVolumeM3) * 100)
                  : 0

              return (
                <Card key={vehicle.id} className="relative overflow-hidden hover:border-primary/50 transition-all">
                  <div className="p-5 space-y-4">
                    {/* Header do Card */}
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-base font-bold tracking-wider px-2 py-0.5 rounded bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
                            {vehicle.plate}
                          </span>
                          <Badge
                            variant={
                              vehicle.status === 'disponivel'
                                ? 'success'
                                : vehicle.status === 'em_rota'
                                ? 'info'
                                : 'warning'
                            }
                            size="sm"
                            withDot
                          >
                            {vehicle.status === 'disponivel'
                              ? 'Disponível'
                              : vehicle.status === 'em_rota'
                              ? 'Em Rota'
                              : 'Em Manutenção'}
                          </Badge>
                        </div>
                        <h4 className="font-semibold text-foreground text-sm mt-1.5">
                          {vehicle.brand} {vehicle.model} ({vehicle.year})
                        </h4>
                        <p className="text-xs text-muted-foreground">{vehicle.type}</p>
                      </div>
                    </div>

                    {/* Capacidades & Carga Atual */}
                    <div className="space-y-2.5 p-3 rounded-lg bg-muted/30 border text-xs">
                      <div>
                        <div className="flex justify-between text-muted-foreground mb-1">
                          <span>
                            Capacidade Peso: <strong>{formatWeight(vehicle.maxWeightKg)}</strong>
                          </span>
                          <span className="font-medium text-foreground">
                            {formatWeight(vehicle.currentLoadKg)} ({weightOccupancy}%)
                          </span>
                        </div>
                        <Progress
                          value={weightOccupancy}
                          indicatorClassName={weightOccupancy > 90 ? 'bg-amber-500' : 'bg-primary'}
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-muted-foreground mb-1">
                          <span>
                            Capacidade Cúbica: <strong>{formatVolume(vehicle.maxVolumeM3)}</strong>
                          </span>
                          <span className="font-medium text-foreground">
                            {formatVolume(vehicle.currentLoadM3)} ({volumeOccupancy}%)
                          </span>
                        </div>
                        <Progress
                          value={volumeOccupancy}
                          indicatorClassName={volumeOccupancy > 90 ? 'bg-amber-500' : 'bg-blue-500'}
                        />
                      </div>
                    </div>

                    {/* Odômetro e Manutenção */}
                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Gauge className="h-3.5 w-3.5 text-primary" />
                        <span>{vehicle.odometerKm.toLocaleString('pt-BR')} km</span>
                      </div>
                      <div className="flex items-center gap-1.5 justify-end">
                        <Wrench
                          className={`h-3.5 w-3.5 ${
                            isMaintenanceClose ? 'text-amber-500' : 'text-muted-foreground'
                          }`}
                        />
                        <span
                          className={
                            isMaintenanceClose
                              ? 'text-amber-600 dark:text-amber-400 font-semibold'
                              : 'text-muted-foreground'
                          }
                        >
                          Rev. {vehicle.nextMaintenanceKm.toLocaleString('pt-BR')} km
                        </span>
                      </div>
                    </div>

                    {/* Documentação & Regularidade ANTT/CRLV */}
                    <div className="p-2.5 rounded-lg bg-background border text-[11px] space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Licenciamento (CRLV):</span>
                        <span
                          className={`font-semibold ${
                            new Date(vehicle.crlvValidUntil).getTime() < new Date('2026-11-26').getTime()
                              ? 'text-destructive font-bold'
                              : 'text-foreground'
                          }`}
                        >
                          {vehicle.crlvValidUntil}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">RNTRC / ANTT:</span>
                        <span className="text-foreground">{vehicle.anttRegisterValidUntil}</span>
                      </div>
                      {vehicle.tiresStatus === 'troca_urgente' && (
                        <div className="text-destructive font-bold text-[10px] pt-0.5">
                          ⚠️ Pneus com desgaste crítico
                        </div>
                      )}
                    </div>

                    {/* Motorista Alocado */}
                    {vehicle.currentDriverName && (
                      <div className="text-xs text-muted-foreground border-t pt-2">
                        Motorista atual: <strong className="text-foreground">{vehicle.currentDriverName}</strong>
                      </div>
                    )}

                    {/* Ações Rápidas de Status */}
                    <div className="flex gap-2 pt-1 border-t">
                      {vehicle.status !== 'disponivel' && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 text-xs h-8"
                          onClick={() => onUpdateVehicleStatus(vehicle.id, 'disponivel')}
                        >
                          Liberar Veículo
                        </Button>
                      )}
                      {vehicle.status !== 'manutencao' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="flex-1 text-xs h-8"
                          onClick={() => onUpdateVehicleStatus(vehicle.id, 'manutencao')}
                        >
                          Mandar p/ Oficina
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        </TabsContent>

        {/* ABA: MOTORISTAS */}
        <TabsContent value="motoristas" className="space-y-4 pt-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {drivers.map((driver) => {
              const isToxicClose = new Date(driver.toxicExamValidUntil).getTime() - Date.now() < 90 * 86400000

              return (
                <Card key={driver.id} className="hover:border-primary/40 transition-all">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base font-semibold">{driver.name}</CardTitle>
                        <CardDescription className="flex items-center gap-1.5 text-xs mt-1">
                          <Phone className="h-3 w-3" />
                          <a
                            href={`https://wa.me/55${driver.phone.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline"
                          >
                            {driver.phone}
                          </a>
                        </CardDescription>
                      </div>
                      <Badge
                        variant={
                          driver.status === 'disponivel'
                            ? 'success'
                            : driver.status === 'em_rota'
                            ? 'info'
                            : 'secondary'
                        }
                        size="sm"
                        withDot
                      >
                        {driver.status === 'disponivel'
                          ? 'Disponível'
                          : driver.status === 'em_rota'
                          ? 'Em Rota'
                          : 'Folga'}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 text-xs">
                    <div className="p-2.5 rounded-lg bg-muted/30 border space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">CNH Categoria:</span>
                        <strong className="font-mono text-primary font-bold">Cat. {driver.cnhCategory}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Validade CNH:</span>
                        <span>{driver.cnhExpiry}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Toxicológico:</span>
                        <span
                          className={`font-medium ${
                            isToxicClose ? 'text-amber-600 dark:text-amber-400 font-bold' : ''
                          }`}
                        >
                          {driver.toxicExamValidUntil}
                        </span>
                      </div>
                      {driver.asoExpiry && (
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">ASO Periódico:</span>
                          <span
                            className={
                              new Date(driver.asoExpiry).getTime() - new Date('2026-11-26').getTime() <=
                              15 * 86400000
                                ? 'text-amber-600 dark:text-amber-400 font-bold'
                                : ''
                            }
                          >
                            {driver.asoExpiry}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-muted-foreground">Entregas no mês:</span>
                      <strong className="text-foreground">{driver.completedDeliveriesThisMonth}</strong>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Veículo Vinculado:</span>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {driver.vehicleAssignedPlate || 'Nenhum'}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
