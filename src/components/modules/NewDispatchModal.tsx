import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Route, Truck, AlertTriangle, Check, Scale } from 'lucide-react'
import { Vehicle, Driver, Delivery, RouteDispatch } from '@/types/logistics'
import { formatCurrency, formatWeight, formatVolume } from '@/lib/utils'

interface NewDispatchModalProps {
  isOpen: boolean
  onClose: () => void
  vehicles: Vehicle[]
  drivers: Driver[]
  pendingDeliveries: Delivery[]
  onCreateRoute: (newRoute: RouteDispatch, deliveryIds: string[]) => void
}

export const NewDispatchModal: React.FC<NewDispatchModalProps> = ({
  isOpen,
  onClose,
  vehicles,
  drivers,
  pendingDeliveries,
  onCreateRoute,
}) => {
  const [routeTitle, setRouteTitle] = useState('Rota São Paulo - Zona Sul / Oeste')
  const [selectedVehicleId, setSelectedVehicleId] = useState(
    vehicles.find((v) => v.status === 'disponivel')?.id || vehicles[0]?.id || ''
  )
  const [selectedDriverId, setSelectedDriverId] = useState(
    drivers.find((d) => d.status === 'disponivel')?.id || drivers[0]?.id || ''
  )
  const [selectedDeliveryIds, setSelectedDeliveryIds] = useState<string[]>(
    pendingDeliveries.map((d) => d.id)
  )

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId)
  const selectedDriver = drivers.find((d) => d.id === selectedDriverId)

  // Somatórias das entregas selecionadas
  const selectedDeliveries = pendingDeliveries.filter((d) =>
    selectedDeliveryIds.includes(d.id)
  )
  const totalWeight = selectedDeliveries.reduce((sum, d) => sum + d.weightKg, 0)
  const totalVolume = selectedDeliveries.reduce((sum, d) => sum + d.volumeM3, 0)
  const totalFreight = selectedDeliveries.reduce((sum, d) => sum + d.freightValue, 0)

  const maxWeight = selectedVehicle?.maxWeightKg || 1
  const maxVolume = selectedVehicle?.maxVolumeM3 || 1

  const weightOccupancy = Math.round((totalWeight / maxWeight) * 100)
  const volumeOccupancy = Math.round((totalVolume / maxVolume) * 100)

  const isOverweight = weightOccupancy > 100
  const isOvervolume = volumeOccupancy > 100

  const toggleDeliverySelection = (id: string) => {
    if (selectedDeliveryIds.includes(id)) {
      setSelectedDeliveryIds(selectedDeliveryIds.filter((item) => item !== id))
    } else {
      setSelectedDeliveryIds([...selectedDeliveryIds, id])
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedVehicle || !selectedDriver || selectedDeliveryIds.length === 0) return

    const newRoute: RouteDispatch = {
      id: `rot-${Date.now()}`,
      code: `ROTA-${Date.now().toString().slice(-4)}`,
      title: routeTitle,
      vehiclePlate: selectedVehicle.plate,
      vehicleType: selectedVehicle.type,
      driverName: selectedDriver.name,
      driverPhone: selectedDriver.phone,
      departureDate: new Date().toISOString().replace('T', ' ').slice(0, 16),
      status: 'em_rota',
      region: 'Região Metropolitana',
      deliveryIds: selectedDeliveryIds,
      totalStops: selectedDeliveryIds.length,
      completedStops: 0,
      totalWeightKg: totalWeight,
      maxWeightCapacityKg: selectedVehicle.maxWeightKg,
      totalVolumeM3: totalVolume,
      maxVolumeCapacityM3: selectedVehicle.maxVolumeM3,
      totalFreightValue: totalFreight,
      estimatedDistanceKm: 65,
    }

    onCreateRoute(newRoute, selectedDeliveryIds)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-xs flex items-center justify-center text-primary shrink-0">
              <Route className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-lg font-semibold text-foreground">
                  Novo Despacho Operacional
                </DialogTitle>
                <Badge variant="info" size="sm" withDot>TMS Roteirizador</Badge>
              </div>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Validação automática de cubagem, capacidade de peso e formação de romaneio de carga.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Identificação da Rota */}
          <div className="space-y-1.5">
            <Label htmlFor="routeTitle" className="text-xs">
              Nome / Identificação do Romaneio
            </Label>
            <Input
              id="routeTitle"
              value={routeTitle}
              onChange={(e) => setRouteTitle(e.target.value)}
              required
            />
          </div>

          {/* Seleção de Veículo e Motorista */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="selectVehicle" className="text-xs">
                Veículo Alocado
              </Label>
              <select
                id="selectVehicle"
                aria-label="Selecionar veículo para a rota"
                value={selectedVehicleId}
                onChange={(e) => setSelectedVehicleId(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plate} - {v.model} ({v.type}) • {(v.maxWeightKg / 1000).toFixed(1)}t
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="selectDriver" className="text-xs">
                Motorista Responsável
              </Label>
              <select
                id="selectDriver"
                aria-label="Selecionar motorista para a rota"
                value={selectedDriverId}
                onChange={(e) => setSelectedDriverId(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} (CNH Cat. {d.cnhCategory})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Indicador de Cubagem & Balança em Tempo Real */}
          <div className="p-4 rounded-xl border bg-muted/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-xs flex items-center gap-1.5 text-foreground">
                <Scale className="h-4 w-4 text-primary" />
                Conformidade de Carga vs. Capacidade do Caminhão
              </span>
              <span className="text-xs text-muted-foreground">
                {selectedDeliveries.length} notas selecionadas
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="flex justify-between text-muted-foreground mb-1">
                  <span>Peso Carregado</span>
                  <strong className={isOverweight ? 'text-destructive font-bold' : 'text-foreground'}>
                    {formatWeight(totalWeight)} / {formatWeight(maxWeight)} ({weightOccupancy}%)
                  </strong>
                </div>
                <Progress
                  value={weightOccupancy}
                  indicatorClassName={isOverweight ? 'bg-destructive' : 'bg-primary'}
                />
              </div>

              <div>
                <div className="flex justify-between text-muted-foreground mb-1">
                  <span>Volume Carregado</span>
                  <strong className={isOvervolume ? 'text-destructive font-bold' : 'text-foreground'}>
                    {formatVolume(totalVolume)} / {formatVolume(maxVolume)} ({volumeOccupancy}%)
                  </strong>
                </div>
                <Progress
                  value={volumeOccupancy}
                  indicatorClassName={isOvervolume ? 'bg-destructive' : 'bg-blue-500'}
                />
              </div>
            </div>

            {/* Alerta de Sobrepeso */}
            {(isOverweight || isOvervolume) && (
              <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 flex items-center gap-2 text-destructive text-xs">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  <strong>Atenção:</strong> Carga excede a capacidade legal do veículo! Desmarque pedidos para evitar multas de balança na rodovia.
                </span>
              </div>
            )}
          </div>

          {/* Seleção de Entregas Pendentes */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold">
              Selecione as Entregas para Este Romaneio
            </Label>

            <div className="border rounded-lg max-h-48 overflow-y-auto divide-y text-xs">
              {pendingDeliveries.map((delivery) => {
                const isSelected = selectedDeliveryIds.includes(delivery.id)
                return (
                  <div
                    key={delivery.id}
                    onClick={() => toggleDeliverySelection(delivery.id)}
                    className={`p-3 flex items-center justify-between cursor-pointer transition-colors ${
                      isSelected ? 'bg-primary/10' : 'hover:bg-muted/40'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        className="rounded border-input text-primary focus:ring-primary h-4 w-4"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-foreground">
                            {delivery.invoiceNumber}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {delivery.recipientName}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {delivery.city} - {delivery.neighborhood}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="block font-medium">
                        {formatWeight(delivery.weightKg)} • {formatVolume(delivery.volumeM3)}
                      </span>
                      <span className="text-[11px] text-primary font-semibold">
                        {formatCurrency(delivery.freightValue)}
                      </span>
                    </div>
                  </div>
                )
              })}

              {pendingDeliveries.length === 0 && (
                <div className="p-4 text-center text-muted-foreground text-xs">
                  Não há notas fiscais pendentes no momento.
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="pt-3 border-t flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} className="shadow-xs">
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isOverweight || isOvervolume || selectedDeliveryIds.length === 0}
              className="gap-1.5 shadow-xs"
            >
              <Check className="h-4 w-4" />
              Liberar Despacho ({selectedDeliveryIds.length} paradas)
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
