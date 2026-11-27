import React, { useState, useRef } from 'react'
import {
  Route,
  PackageCheck,
  Truck,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Search,
  Plus,
  Send,
  Eye,
  Camera,
  User,
  Scale,
  Maximize2,
  GripVertical,
  Receipt,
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
import { Delivery, RouteDispatch, Vehicle, DeliveryStatus } from '@/types/logistics'
import { DamdfeModal } from '@/components/modules/DamdfeModal'
import { formatCurrency, formatWeight, formatVolume, cn } from '@/lib/utils'

interface RoutingDeliveryModuleProps {
  deliveries: Delivery[]
  routes: RouteDispatch[]
  vehicles: Vehicle[]
  onOpenTrackingModal: (delivery: Delivery) => void
  onUpdateDeliveryStatus: (
    deliveryId: string,
    status: DeliveryStatus,
    reason?: string,
    podUrl?: string
  ) => void
  onOpenNewDispatch: () => void
}

export const RoutingDeliveryModule: React.FC<RoutingDeliveryModuleProps> = ({
  deliveries,
  routes,
  vehicles,
  onOpenTrackingModal,
  onUpdateDeliveryStatus,
  onOpenNewDispatch,
}) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [activeTab, setActiveTab] = useState<'kanban' | 'rotas' | 'pendentes'>('kanban')
  const [selectedRouteForDamdfe, setSelectedRouteForDamdfe] = useState<RouteDispatch | null>(null)
  const [isDamdfeOpen, setIsDamdfeOpen] = useState(false)

  // Estado do Drag & Drop do Kanban
  const [draggedDeliveryId, setDraggedDeliveryId] = useState<string | null>(null)
  const [activeDropColumn, setActiveDropColumn] = useState<DeliveryStatus | null>(null)
  const isDraggingRef = useRef(false)

  const handleDropStatus = (deliveryId: string, targetStatus: DeliveryStatus) => {
    const delivery = deliveries.find((d) => d.id === deliveryId)
    if (!delivery || delivery.status === targetStatus) return

    if (targetStatus === 'entregue') {
      onUpdateDeliveryStatus(
        deliveryId,
        'entregue',
        undefined,
        delivery.podPhotoUrl ||
          'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80'
      )
    } else if (targetStatus === 'ocorrencia') {
      onUpdateDeliveryStatus(
        deliveryId,
        'ocorrencia',
        delivery.occurrenceReason || 'Ocorrência apontada no remanejo operacional'
      )
    } else {
      onUpdateDeliveryStatus(deliveryId, targetStatus)
    }
  }

  const getDropZoneProps = (columnStatus: DeliveryStatus) => ({
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      if (activeDropColumn !== columnStatus) {
        setActiveDropColumn(columnStatus)
      }
    },
    onDragLeave: (e: React.DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node)) {
        setActiveDropColumn(null)
      }
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      const deliveryId = e.dataTransfer.getData('text/plain') || draggedDeliveryId
      setActiveDropColumn(null)
      setDraggedDeliveryId(null)
      setTimeout(() => {
        isDraggingRef.current = false
      }, 150)
      if (deliveryId) {
        handleDropStatus(deliveryId, columnStatus)
      }
    },
  })

  const filteredDeliveries = deliveries.filter((d) => {
    return (
      d.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.trackingCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.recipientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.city.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })

  // Agrupamento por colunas do Kanban
  const pendingDeliveries = filteredDeliveries.filter((d) => d.status === 'pendente')
  const inTransitDeliveries = filteredDeliveries.filter((d) => d.status === 'em_transito')
  const deliveredDeliveries = filteredDeliveries.filter((d) => d.status === 'entregue')
  const occurrenceDeliveries = filteredDeliveries.filter((d) => d.status === 'ocorrencia')

  return (
    <div className="space-y-6">
      {/* Page Header no Padrão Untitled UI */}
      <PageHeader
        badge={
          <Badge variant="default" withDot>
            TMS • Despacho & Tracking
          </Badge>
        }
        title="Roteirização, Despacho & Rastreamento"
        description="Sequenciamento de paradas, controle de cubagem/peso, romaneios e comprovantes digitais de entrega (POD)."
        actions={
          <Button size="sm" onClick={onOpenNewDispatch} className="gap-2 shadow-xs">
            <Route className="h-4 w-4" />
            Criar Nova Rota
          </Button>
        }
      />

      {/* Navegação entre Visualizações */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por NF-e, rastreio, cliente ou cidade..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as any)}
          className="w-full sm:w-auto"
        >
          <TabsList className="grid grid-cols-3 w-full sm:w-auto">
            <TabsTrigger value="kanban" className="text-xs">
              Kanban de Status
            </TabsTrigger>
            <TabsTrigger value="rotas" className="text-xs">
              Rotas Ativas ({routes.length})
            </TabsTrigger>
            <TabsTrigger value="pendentes" className="text-xs">
              Cargas Pendentes ({pendingDeliveries.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* ABA 1: KANBAN DE RASTREAMENTO */}
      {activeTab === 'kanban' && (
        <div className="space-y-3">
          {/* Dica de arrastar cards */}
          <div className="flex items-center justify-between text-xs text-muted-foreground pb-0.5">
            <div className="flex items-center gap-1.5 font-medium bg-muted/60 px-2.5 py-1 rounded-md border border-border">
              <GripVertical className="h-3.5 w-3.5 text-orange-500 animate-pulse" />
              <span>Arraste os cards entre as colunas para atualizar o status do frete em tempo real</span>
            </div>
            <span className="text-[11px] text-muted-foreground hidden sm:inline">
              Clique em um card para abrir detalhes & comprovante POD
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Coluna 1: Pendentes de Roteirização */}
            <div
              {...getDropZoneProps('pendente')}
              className={cn(
                "space-y-3 rounded-2xl border p-3.5 shadow-2xs transition-all",
                activeDropColumn === 'pendente'
                  ? "border-orange-500 bg-orange-500/10 ring-2 ring-orange-500/20 scale-[1.01]"
                  : "border-border bg-muted/40"
              )}
            >
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-slate-400" />
                  <h3 className="font-semibold text-xs text-muted-foreground uppercase tracking-wider">Aguardando Rota</h3>
                </div>
                <Badge variant="secondary" size="sm">
                  {pendingDeliveries.length}
                </Badge>
              </div>

              {activeDropColumn === 'pendente' && (
                <div className="py-2.5 px-2 text-center text-xs font-semibold text-orange-600 dark:text-orange-400 border-2 border-dashed border-orange-400 dark:border-orange-500 rounded-xl bg-orange-500/10 animate-pulse">
                  Solte aqui para mover para Aguardando Rota
                </div>
              )}

              <div className="space-y-2.5 min-h-[400px]">
                {pendingDeliveries.map((delivery) => (
                  <Card
                    key={delivery.id}
                    draggable
                    onDragStart={(e) => {
                      isDraggingRef.current = true
                      e.dataTransfer.setData('text/plain', delivery.id)
                      e.dataTransfer.effectAllowed = 'move'
                      setDraggedDeliveryId(delivery.id)
                    }}
                    onDragEnd={() => {
                      setDraggedDeliveryId(null)
                      setActiveDropColumn(null)
                      setTimeout(() => {
                        isDraggingRef.current = false
                      }, 150)
                    }}
                    onClick={() => {
                      if (!isDraggingRef.current) {
                        onOpenTrackingModal(delivery)
                      }
                    }}
                    className={cn(
                      "p-3.5 transition-all border border-border bg-card shadow-xs rounded-xl cursor-grab active:cursor-grabbing select-none group",
                      draggedDeliveryId === delivery.id ? "opacity-30 scale-95 border-dashed border-orange-500" : "hover:shadow-md hover:border-orange-500/50"
                    )}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-1.5">
                        <GripVertical className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-orange-500 shrink-0" />
                        <span className="font-mono text-xs font-bold text-foreground">
                          {delivery.invoiceNumber}
                        </span>
                      </div>
                      <Badge variant="outline" size="sm" className="font-mono text-[10px]">
                        {delivery.trackingCode}
                      </Badge>
                    </div>

                    <p className="text-xs font-semibold text-foreground mt-1 truncate">
                      {delivery.recipientName}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {delivery.city} - {delivery.neighborhood}
                    </p>

                    <div className="flex justify-between items-center text-[11px] text-muted-foreground pt-2.5 border-t border-border mt-2">
                      <span className="font-medium">{formatWeight(delivery.weightKg)} • {formatVolume(delivery.volumeM3)}</span>
                      <span className="font-semibold text-primary">{formatCurrency(delivery.freightValue)}</span>
                    </div>
                  </Card>
                ))}

                {pendingDeliveries.length === 0 && (
                  <div className="text-center py-12 text-xs text-muted-foreground border-2 border-dashed border-border rounded-xl">
                    Nenhum pedido pendente. Arraste cards para cá.
                  </div>
                )}
              </div>
            </div>

            {/* Coluna 2: Em Trânsito */}
            <div
              {...getDropZoneProps('em_transito')}
              className={cn(
                "space-y-3 rounded-2xl border p-3.5 shadow-2xs transition-all",
                activeDropColumn === 'em_transito'
                  ? "border-orange-500 bg-orange-500/10 ring-2 ring-orange-500/20 scale-[1.01]"
                  : "border-border bg-muted/40"
              )}
            >
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-orange-500 animate-pulse" />
                  <h3 className="font-semibold text-xs text-muted-foreground uppercase tracking-wider">Em Trânsito</h3>
                </div>
                <Badge variant="warning" size="sm">
                  {inTransitDeliveries.length}
                </Badge>
              </div>

              {activeDropColumn === 'em_transito' && (
                <div className="py-2.5 px-2 text-center text-xs font-semibold text-orange-600 dark:text-orange-400 border-2 border-dashed border-orange-400 dark:border-orange-500 rounded-xl bg-orange-500/10 animate-pulse">
                  Solte aqui para marcar Em Trânsito
                </div>
              )}

              <div className="space-y-2.5 min-h-[400px]">
                {inTransitDeliveries.map((delivery) => (
                  <Card
                    key={delivery.id}
                    draggable
                    onDragStart={(e) => {
                      isDraggingRef.current = true
                      e.dataTransfer.setData('text/plain', delivery.id)
                      e.dataTransfer.effectAllowed = 'move'
                      setDraggedDeliveryId(delivery.id)
                    }}
                    onDragEnd={() => {
                      setDraggedDeliveryId(null)
                      setActiveDropColumn(null)
                      setTimeout(() => {
                        isDraggingRef.current = false
                      }, 150)
                    }}
                    className={cn(
                      "p-3.5 transition-all border border-border bg-card shadow-xs rounded-xl cursor-grab active:cursor-grabbing select-none group",
                      draggedDeliveryId === delivery.id ? "opacity-30 scale-95 border-dashed border-orange-500" : "hover:shadow-md hover:border-orange-500/50"
                    )}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-1.5">
                        <GripVertical className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-orange-500 shrink-0" />
                        <span className="font-mono text-xs font-bold text-foreground">
                          {delivery.invoiceNumber}
                        </span>
                      </div>
                      <Badge variant="warning" size="sm" withDot>
                        {delivery.assignedVehiclePlate || 'Em Rota'}
                      </Badge>
                    </div>

                    <p className="text-xs font-semibold text-foreground mt-1 truncate">
                      {delivery.recipientName}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {delivery.address}, {delivery.city}
                    </p>

                    <div className="text-[11px] text-orange-600 dark:text-orange-400 font-medium mt-1 flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{delivery.assignedDriverName}</span>
                    </div>

                    <div className="flex justify-between items-center pt-2.5 border-t border-border mt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-[11px] shadow-xs"
                        onClick={() => onOpenTrackingModal(delivery)}
                      >
                        <Eye className="h-3 w-3 mr-1" /> Rastreio
                      </Button>
                      <div className="flex gap-1">
                        <Button
                          variant="success"
                          size="sm"
                          className="h-7 px-2 text-[11px] shadow-xs"
                          onClick={() =>
                            onUpdateDeliveryStatus(
                              delivery.id,
                              'entregue',
                              undefined,
                              'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80'
                            )
                          }
                          title="Confirmar Entrega com Canhoto"
                        >
                          <Camera className="h-3 w-3 mr-1" /> POD
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}

                {inTransitDeliveries.length === 0 && (
                  <div className="text-center py-12 text-xs text-muted-foreground border-2 border-dashed border-border rounded-xl">
                    Nenhum pedido em trânsito. Arraste cards para cá.
                  </div>
                )}
              </div>
            </div>

            {/* Coluna 3: Entregas Concluídas (POD / Canhoto) */}
            <div
              {...getDropZoneProps('entregue')}
              className={cn(
                "space-y-3 rounded-2xl border p-3.5 shadow-2xs transition-all",
                activeDropColumn === 'entregue'
                  ? "border-orange-500 bg-orange-500/10 ring-2 ring-orange-500/20 scale-[1.01]"
                  : "border-border bg-muted/40"
              )}
            >
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <h3 className="font-semibold text-xs text-muted-foreground uppercase tracking-wider">Entregues</h3>
                </div>
                <Badge variant="success" size="sm">
                  {deliveredDeliveries.length}
                </Badge>
              </div>

              {activeDropColumn === 'entregue' && (
                <div className="py-2.5 px-2 text-center text-xs font-semibold text-emerald-600 dark:text-emerald-400 border-2 border-dashed border-emerald-400 dark:border-emerald-500 rounded-xl bg-emerald-500/10 animate-pulse">
                  Solte aqui para marcar como Entregue (POD)
                </div>
              )}

              <div className="space-y-2.5 min-h-[400px]">
                {deliveredDeliveries.map((delivery) => (
                  <Card
                    key={delivery.id}
                    draggable
                    onDragStart={(e) => {
                      isDraggingRef.current = true
                      e.dataTransfer.setData('text/plain', delivery.id)
                      e.dataTransfer.effectAllowed = 'move'
                      setDraggedDeliveryId(delivery.id)
                    }}
                    onDragEnd={() => {
                      setDraggedDeliveryId(null)
                      setActiveDropColumn(null)
                      setTimeout(() => {
                        isDraggingRef.current = false
                      }, 150)
                    }}
                    className={cn(
                      "p-3.5 transition-all border border-border bg-card shadow-xs rounded-xl cursor-grab active:cursor-grabbing select-none group",
                      draggedDeliveryId === delivery.id ? "opacity-30 scale-95 border-dashed border-orange-500" : "hover:shadow-md hover:border-emerald-500/50"
                    )}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-1.5">
                        <GripVertical className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-emerald-500 shrink-0" />
                        <span className="font-mono text-xs font-bold text-foreground">
                          {delivery.invoiceNumber}
                        </span>
                      </div>
                      <Badge variant="success" size="sm" withDot>
                        POD Válido
                      </Badge>
                    </div>

                    <p className="text-xs font-semibold text-foreground mt-1 truncate">
                      {delivery.recipientName}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {delivery.city} ({delivery.neighborhood})
                    </p>

                    <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1 flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Entregue às {delivery.deliveredAt?.slice(11, 16) || '14:30'}</span>
                    </div>

                    <div className="pt-2.5 border-t border-border mt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full h-7 text-[11px] gap-1 shadow-xs"
                        onClick={() => onOpenTrackingModal(delivery)}
                      >
                        <FileText className="h-3 w-3 text-emerald-600" />
                        Ver Comprovante Assinado
                      </Button>
                    </div>
                  </Card>
                ))}

                {deliveredDeliveries.length === 0 && (
                  <div className="text-center py-12 text-xs text-muted-foreground border-2 border-dashed border-border rounded-xl">
                    Nenhum pedido entregue ainda. Arraste cards para cá.
                  </div>
                )}
              </div>
            </div>

            {/* Coluna 4: Ocorrências / Insucessos */}
            <div
              {...getDropZoneProps('ocorrencia')}
              className={cn(
                "space-y-3 rounded-2xl border p-3.5 shadow-2xs transition-all",
                activeDropColumn === 'ocorrencia'
                  ? "border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/20 scale-[1.01]"
                  : "border-border bg-muted/40"
              )}
            >
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  <h3 className="font-semibold text-xs text-muted-foreground uppercase tracking-wider">Ocorrências</h3>
                </div>
                <Badge variant="destructive" size="sm">
                  {occurrenceDeliveries.length}
                </Badge>
              </div>

              {activeDropColumn === 'ocorrencia' && (
                <div className="py-2.5 px-2 text-center text-xs font-semibold text-amber-600 dark:text-amber-400 border-2 border-dashed border-amber-400 dark:border-amber-500 rounded-xl bg-amber-500/10 animate-pulse">
                  Solte aqui para apontar Ocorrência
                </div>
              )}

              <div className="space-y-2.5 min-h-[400px]">
                {occurrenceDeliveries.map((delivery) => (
                  <Card
                    key={delivery.id}
                    draggable
                    onDragStart={(e) => {
                      isDraggingRef.current = true
                      e.dataTransfer.setData('text/plain', delivery.id)
                      e.dataTransfer.effectAllowed = 'move'
                      setDraggedDeliveryId(delivery.id)
                    }}
                    onDragEnd={() => {
                      setDraggedDeliveryId(null)
                      setActiveDropColumn(null)
                      setTimeout(() => {
                        isDraggingRef.current = false
                      }, 150)
                    }}
                    className={cn(
                      "p-3.5 transition-all border border-border bg-card shadow-xs rounded-xl cursor-grab active:cursor-grabbing select-none group",
                      draggedDeliveryId === delivery.id ? "opacity-30 scale-95 border-dashed border-orange-500" : "hover:shadow-md hover:border-amber-500/50"
                    )}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-1.5">
                        <GripVertical className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-amber-500 shrink-0" />
                        <span className="font-mono text-xs font-bold text-amber-900 dark:text-amber-300">
                          {delivery.invoiceNumber}
                        </span>
                      </div>
                      <Badge variant="warning" size="sm" withDot>
                        Reagendar
                      </Badge>
                    </div>

                    <p className="text-xs font-semibold text-foreground mt-1 truncate">
                      {delivery.recipientName}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {delivery.city} - {delivery.neighborhood}
                    </p>

                    <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-[11px] text-amber-900 dark:text-amber-200 mt-2">
                      {delivery.occurrenceReason}
                    </div>

                    <div className="pt-2.5 border-t border-border mt-2 flex gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full h-7 text-[11px] shadow-xs"
                        onClick={() => onUpdateDeliveryStatus(delivery.id, 'em_transito')}
                      >
                        Retentar Entrega
                      </Button>
                    </div>
                  </Card>
                ))}

                {occurrenceDeliveries.length === 0 && (
                  <div className="text-center py-12 text-xs text-muted-foreground border-2 border-dashed border-border rounded-xl">
                    Nenhuma ocorrência registrada.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: ROTAS ATIVAS & DESPACHO */}
      {activeTab === 'rotas' && (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {routes.map((route) => {
              const weightOccupancy = Math.round(
                (route.totalWeightKg / route.maxWeightCapacityKg) * 100
              )
              const volumeOccupancy = Math.round(
                (route.totalVolumeM3 / route.maxVolumeCapacityM3) * 100
              )

              return (
                <Card key={route.id} className="p-5 space-y-4 hover:border-primary/50 transition-all">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="info" className="font-mono font-bold text-xs">
                          {route.code}
                        </Badge>
                        <Badge variant={route.status === 'em_rota' ? 'success' : 'secondary'}>
                          {route.status === 'em_rota' ? 'Em Rota' : route.status}
                        </Badge>
                      </div>
                      <h4 className="font-semibold text-base mt-2 text-foreground">{route.title}</h4>
                      <p className="text-xs text-muted-foreground">
                        Região: <strong>{route.region}</strong> • {route.estimatedDistanceKm} km estimados
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-xs text-muted-foreground">Frete Total</span>
                      <p className="text-base font-bold text-foreground">
                        {formatCurrency(route.totalFreightValue)}
                      </p>
                    </div>
                  </div>

                  {/* Informações do Veículo e Motorista */}
                  <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-muted/30 border text-xs">
                    <div>
                      <span className="text-muted-foreground">Veículo:</span>
                      <p className="font-semibold text-foreground font-mono">
                        {route.vehiclePlate} ({route.vehicleType})
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Motorista:</span>
                      <p className="font-semibold text-foreground">{route.driverName}</p>
                    </div>
                  </div>

                  {/* Barras de Ocupação da Rota */}
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <div className="flex justify-between text-muted-foreground mb-1">
                        <span>Ocupação Peso</span>
                        <strong className="text-foreground">
                          {formatWeight(route.totalWeightKg)} ({weightOccupancy}%)
                        </strong>
                      </div>
                      <Progress
                        value={weightOccupancy}
                        indicatorClassName={weightOccupancy > 95 ? 'bg-destructive' : 'bg-primary'}
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-muted-foreground mb-1">
                        <span>Ocupação Cúbica</span>
                        <strong className="text-foreground">
                          {formatVolume(route.totalVolumeM3)} ({volumeOccupancy}%)
                        </strong>
                      </div>
                      <Progress
                        value={volumeOccupancy}
                        indicatorClassName={volumeOccupancy > 95 ? 'bg-destructive' : 'bg-blue-500'}
                      />
                    </div>
                  </div>

                  {/* Paradas da Rota */}
                  <div className="pt-2 border-t flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">
                      Paradas: <strong>{route.completedStops} de {route.totalStops} entregues</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs h-8 gap-1.5 border-orange-500/40 text-orange-400 hover:bg-orange-500/10 cursor-pointer"
                        onClick={() => {
                          setSelectedRouteForDamdfe(route)
                          setIsDamdfeOpen(true)
                        }}
                      >
                        <Receipt className="h-3.5 w-3.5 text-orange-400" />
                        <span>Ver DAMDFE</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs h-8"
                        onClick={() => setActiveTab('kanban')}
                      >
                        Ver no Kanban
                      </Button>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {/* ABA 3: CARGAS PENDENTES (TABELA RESPONSIVA) */}
      {activeTab === 'pendentes' && (
        <Card className="p-4 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-semibold text-base">Cargas Aguardando Formação de Rota</h3>
              <p className="text-xs text-muted-foreground">
                Selecione as notas para agrupar em um novo romaneio de expedição.
              </p>
            </div>
            <Button size="sm" onClick={onOpenNewDispatch} className="gap-1.5">
              <Route className="h-3.5 w-3.5" />
              Roteirizar Selecionadas
            </Button>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>NF-e / Rastreio</TableHead>
                <TableHead>Remetente</TableHead>
                <TableHead>Destinatário</TableHead>
                <TableHead>Cidade / UF</TableHead>
                <TableHead>Peso</TableHead>
                <TableHead>Volume</TableHead>
                <TableHead>Frete</TableHead>
                <TableHead className="text-right">Ação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pendingDeliveries.map((delivery) => (
                <TableRow key={delivery.id}>
                  <TableCell className="font-mono font-medium">
                    {delivery.invoiceNumber}
                    <span className="block text-[11px] text-muted-foreground">
                      {delivery.trackingCode}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs">{delivery.clientSender}</TableCell>
                  <TableCell className="text-xs font-semibold">{delivery.recipientName}</TableCell>
                  <TableCell className="text-xs">
                    {delivery.city} / {delivery.state}
                  </TableCell>
                  <TableCell className="text-xs">{formatWeight(delivery.weightKg)}</TableCell>
                  <TableCell className="text-xs">{formatVolume(delivery.volumeM3)}</TableCell>
                  <TableCell className="text-xs font-bold text-foreground">
                    {formatCurrency(delivery.freightValue)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => onOpenTrackingModal(delivery)}
                    >
                      Detalhes
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Modal de Visualização e Impressão do DAMDFE Oficial */}
      <DamdfeModal
        route={selectedRouteForDamdfe}
        deliveries={deliveries}
        isOpen={isDamdfeOpen}
        onClose={() => setIsDamdfeOpen(false)}
      />
    </div>
  )
}
