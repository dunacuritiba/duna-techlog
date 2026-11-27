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
import { Truck } from 'lucide-react'
import { Vehicle, VehicleType } from '@/types/logistics'

interface NewVehicleModalProps {
  isOpen: boolean
  onClose: () => void
  onAddVehicle: (newVehicle: Vehicle) => void
}

export const NewVehicleModal: React.FC<NewVehicleModalProps> = ({
  isOpen,
  onClose,
  onAddVehicle,
}) => {
  const [plate, setPlate] = useState('')
  const [model, setModel] = useState('')
  const [brand, setBrand] = useState('')
  const [year, setYear] = useState(2023)
  const [type, setType] = useState<VehicleType>('VUC (3/4)')
  const [maxWeightKg, setMaxWeightKg] = useState(4500)
  const [maxVolumeM3, setMaxVolumeM3] = useState(28.0)
  const [odometerKm, setOdometerKm] = useState(45000)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!plate || !model || !brand) return

    const newVehicle: Vehicle = {
      id: `veh-${Date.now()}`,
      plate: plate.toUpperCase().trim(),
      model,
      brand,
      year: Number(year),
      type,
      maxWeightKg: Number(maxWeightKg),
      maxVolumeM3: Number(maxVolumeM3),
      odometerKm: Number(odometerKm),
      nextMaintenanceKm: Number(odometerKm) + 10000,
      status: 'disponivel',
      currentLoadKg: 0,
      currentLoadM3: 0,
      crlvValidUntil: `${Number(year) + 1}-12-31`,
      insuranceExpiry: `${Number(year) + 1}-06-30`,
      anttRegisterValidUntil: `${Number(year) + 2}-01-15`,
      tiresStatus: 'bom',
    }

    onAddVehicle(newVehicle)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-xs flex items-center justify-center text-primary shrink-0">
              <Truck className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-lg font-semibold text-foreground">
                  Cadastrar Novo Veículo
                </DialogTitle>
                <Badge variant="info" size="sm" withDot>Frota TMS</Badge>
              </div>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Insira os dados técnicos e capacidades operacionais do caminhão ou utilitário.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3 py-2 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="plate" className="text-xs">
                Placa (Mercosul)
              </Label>
              <Input
                id="plate"
                placeholder="Ex: ABC1D23"
                value={plate}
                onChange={(e) => setPlate(e.target.value)}
                maxLength={8}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="type" className="text-xs">
                Categoria do Veículo
              </Label>
              <select
                id="type"
                value={type}
                onChange={(e) => setType(e.target.value as VehicleType)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="Fiorino / Van">Fiorino / Van</option>
                <option value="VUC (3/4)">VUC (3/4)</option>
                <option value="Toco">Toco</option>
                <option value="Truck">Truck</option>
                <option value="Carreta">Carreta</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1 col-span-2">
              <Label htmlFor="model" className="text-xs">
                Modelo
              </Label>
              <Input
                id="model"
                placeholder="Ex: Accelo 815 / Daily"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="brand" className="text-xs">
                Montadora
              </Label>
              <Input
                id="brand"
                placeholder="Ex: Mercedes"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label htmlFor="weight" className="text-xs">
                Capacidade (Kg)
              </Label>
              <Input
                id="weight"
                type="number"
                value={maxWeightKg}
                onChange={(e) => setMaxWeightKg(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="volume" className="text-xs">
                Cubagem (m³)
              </Label>
              <Input
                id="volume"
                type="number"
                step="0.1"
                value={maxVolumeM3}
                onChange={(e) => setMaxVolumeM3(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="odometer" className="text-xs">
                Odômetro (Km)
              </Label>
              <Input
                id="odometer"
                type="number"
                value={odometerKm}
                onChange={(e) => setOdometerKm(Number(e.target.value))}
                required
              />
            </div>
          </div>

          <DialogFooter className="pt-3 border-t flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} className="shadow-xs">
              Cancelar
            </Button>
            <Button type="submit" size="sm" className="shadow-xs">
              Salvar Veículo
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
