import React, { useState } from 'react'
import {
  Boxes,
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowRightLeft,
  Barcode,
  Search,
  Plus,
  Building,
  CheckCircle,
  AlertCircle,
  Package,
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
import { WarehouseLocation, InventoryItem, WarehouseMovement } from '@/types/logistics'
import { formatCurrency, formatWeight, formatVolume } from '@/lib/utils'

interface WarehouseModuleProps {
  locations: WarehouseLocation[]
  inventory: InventoryItem[]
  movements: WarehouseMovement[]
  onAddStockMovement?: (movement: Omit<WarehouseMovement, 'id'>) => void
}

export const WarehouseModule: React.FC<WarehouseModuleProps> = ({
  locations,
  inventory,
  movements,
}) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterHall, setFilterHall] = useState<string>('todos')

  const crossDockingLocations = locations.filter((l) => l.type === 'cross_docking')
  const standardLocations = locations.filter((l) => l.type !== 'cross_docking')

  const filteredInventory = inventory.filter((item) => {
    return (
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.barcode.includes(searchTerm)
    )
  })

  return (
    <div className="space-y-6">
      {/* Page Header no Padrão Untitled UI */}
      <PageHeader
        badge={
          <Badge variant="success" withDot>
            Galpão Principal • 2 Docas de Cross-Docking
          </Badge>
        }
        title="WMS Leve & Cross-Docking"
        description="Endereçamento simplificado em ruas e posições, triagem rápida sem estocagem prolongada e controle de saldos por SKU."
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-2">
              <Barcode className="h-4 w-4" />
              Conferência / Leitor
            </Button>
            <Button size="sm" className="gap-2 shadow-xs">
              <ArrowDownToLine className="h-4 w-4" />
              Registrar Recebimento
            </Button>
          </>
        }
      />

      <Tabs defaultValue="posicoes" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="posicoes" className="text-xs">
            Endereçamento
          </TabsTrigger>
          <TabsTrigger value="crossdocking" className="text-xs">
            Cross-Docking ({crossDockingLocations.length})
          </TabsTrigger>
          <TabsTrigger value="itens" className="text-xs">
            Itens em Estoque ({inventory.length})
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: ENDEREÇAMENTO & POSIÇÕES */}
        <TabsContent value="posicoes" className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-base">Mapa Visual de Ruas & Posições</h3>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-emerald-500" /> Picking (Nível 1)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-blue-500" /> Pulmão (Nível 2+)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-muted border" /> Posição Livre
              </span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {standardLocations.map((loc) => {
              const occupancy =
                loc.capacityM3 > 0 ? Math.round((loc.occupiedM3 / loc.capacityM3) * 100) : 0

              return (
                <Card
                  key={loc.id}
                  className={`p-4 rounded-xl transition-all shadow-xs ${
                    loc.isOccupied
                      ? 'border-border bg-card hover:shadow-md hover:border-orange-500/40'
                      : 'border-dashed border-border bg-muted/20'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-foreground border border-gray-200 dark:border-gray-700">
                          {loc.code}
                        </span>
                        <Badge variant={loc.type === 'picking' ? 'success' : 'info'} size="sm" withDot>
                          {loc.type === 'picking' ? 'Picking' : 'Pulmão'}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1.5">
                        {loc.hall} • {loc.aisle} • Nível {loc.level}
                      </p>
                    </div>

                    <Badge variant={loc.isOccupied ? 'secondary' : 'outline'} size="sm">
                      {loc.isOccupied ? `${occupancy}% Cheio` : 'Vazio'}
                    </Badge>
                  </div>

                  {loc.isOccupied ? (
                    <div className="mt-3.5 p-3 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800 space-y-2 text-xs">
                      <div>
                        <span className="font-mono text-[11px] text-primary font-semibold">
                          {loc.currentSku}
                        </span>
                        <p className="font-medium text-foreground text-xs truncate">
                          {loc.currentProductName}
                        </p>
                      </div>

                      <div className="flex justify-between items-center pt-2 border-t border-gray-200/60 dark:border-gray-800 text-muted-foreground">
                        <span>Quantidade: <strong className="text-foreground">{loc.currentQuantity} un</strong></span>
                        <span>{loc.occupiedM3} / {loc.capacityM3} m³</span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3.5 py-6 text-center text-xs text-muted-foreground border rounded-lg border-dashed border-gray-200 dark:border-gray-800">
                      Posição livre para alocação
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        </TabsContent>

        {/* ABA 2: CROSS-DOCKING OPERACIONAL */}
        <TabsContent value="crossdocking" className="space-y-4 pt-4">
          <Card className="p-5 border-border bg-card shadow-xs rounded-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-base text-foreground">
                  Docas de Cross-Docking (Triagem Rápida)
                </h3>
                <p className="text-xs text-muted-foreground mt-1 max-w-2xl">
                  Mercadorias recebidas que não entram em estocagem prolongada: são etiquetadas e expedidas diretamente para as rotas de entrega no mesmo dia.
                </p>
              </div>
              <Badge variant="info" withDot className="whitespace-nowrap shrink-0">Operação Ativa</Badge>
            </div>

            <div className="grid gap-4 mt-4 sm:grid-cols-2">
              {crossDockingLocations.map((dock) => (
                <div
                  key={dock.id}
                  className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap gap-2 justify-between items-center">
                    <div>
                      <span className="font-mono font-bold text-sm text-foreground">
                        {dock.code}
                      </span>
                      <span className="text-xs text-muted-foreground ml-1.5 font-normal">({dock.hall})</span>
                    </div>
                    <Badge variant={dock.isOccupied ? 'warning' : 'outline'} size="sm" withDot className="shrink-0">
                      {dock.isOccupied ? 'Carga em Triagem' : 'Doca Desocupada'}
                    </Badge>
                  </div>

                  {dock.isOccupied ? (
                    <div className="space-y-2 text-xs">
                      <p className="font-semibold text-foreground">{dock.currentProductName}</p>
                      <p className="text-muted-foreground">
                        Volume: <strong>{dock.occupiedM3} m³</strong> de {dock.capacityM3} m³ disponíveis
                      </p>
                      <Progress
                        value={(dock.occupiedM3 / dock.capacityM3) * 100}
                        indicatorClassName="bg-amber-500"
                      />
                      <div className="flex gap-2 pt-2">
                        <Button size="sm" className="w-full text-xs h-8 shadow-xs">
                          Despachar para Rota
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="py-5 text-center text-xs text-muted-foreground">
                      Doca pronta para receber o próximo caminhão de transferência.
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        {/* ABA 3: ITENS EM ESTOQUE & MOVIMENTAÇÕES */}
        <TabsContent value="itens" className="space-y-4 pt-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por descrição, SKU ou código de barras..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU / EAN</TableHead>
                <TableHead>Descrição do Item</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Posição</TableHead>
                <TableHead>Saldo Atual</TableHead>
                <TableHead>Peso Unit.</TableHead>
                <TableHead>Valor Unit.</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInventory.map((item) => {
                const isLowStock = item.quantity <= item.minQuantity

                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono text-xs">
                      <strong>{item.sku}</strong>
                      <span className="block text-[10px] text-muted-foreground">{item.barcode}</span>
                    </TableCell>
                    <TableCell className="text-xs font-semibold">{item.name}</TableCell>
                    <TableCell className="text-xs">{item.category}</TableCell>
                    <TableCell className="text-xs font-mono">{item.locationCode}</TableCell>
                    <TableCell className="text-xs font-bold">
                      {item.quantity} un
                    </TableCell>
                    <TableCell className="text-xs">{formatWeight(item.weightUnitKg)}</TableCell>
                    <TableCell className="text-xs">{formatCurrency(item.unitPrice)}</TableCell>
                    <TableCell>
                      {isLowStock ? (
                        <Badge variant="warning" size="sm" withDot>
                          Estoque Baixo
                        </Badge>
                      ) : (
                        <Badge variant="success" size="sm" withDot>
                          Normal
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </div>
  )
}
