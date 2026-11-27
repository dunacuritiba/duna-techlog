import React, { useState, useEffect } from 'react'
import { Header } from '@/components/layout/Header'
import { Sidebar, NavTab } from '@/components/layout/Sidebar'
import { DashboardModule } from '@/components/modules/DashboardModule'
import { FleetModule } from '@/components/modules/FleetModule'
import { RoutingDeliveryModule } from '@/components/modules/RoutingDeliveryModule'
import { WarehouseModule } from '@/components/modules/WarehouseModule'
import { TrackingModal } from '@/components/modules/TrackingModal'
import { NewDispatchModal } from '@/components/modules/NewDispatchModal'
import { NewVehicleModal } from '@/components/modules/NewVehicleModal'
import { GroqComplianceModal } from '@/components/modules/GroqComplianceModal'
import { AiCopilotModule } from '@/components/modules/AiCopilotModule'
import { AcbrFiscalModule } from '@/components/modules/AcbrFiscalModule'
import { runFleetComplianceAudit } from '@/services/groqService'
import {
  initialVehicles,
  initialDrivers,
  initialDeliveries,
  initialRoutes,
  initialWarehouseLocations,
  initialInventoryItems,
  initialWarehouseMovements,
} from '@/data/mockData'
import {
  Vehicle,
  Driver,
  Delivery,
  RouteDispatch,
  WarehouseLocation,
  InventoryItem,
  WarehouseMovement,
  DeliveryStatus,
  VehicleStatus,
  GroqAuditReport,
  TrackingCheckpoint,
  FiscalDeliveryProof,
} from '@/types/logistics'

export function App() {
  // Tema Light como principal e padrão
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('flowlog_theme')
    if (saved) {
      return saved === 'dark'
    }
    return false // Padrão: Light Mode
  })

  // Sincroniza classe dark no documento e persiste preferência
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('flowlog_theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('flowlog_theme', 'light')
    }
  }, [darkMode])

  // Estados dos Módulos
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard')
  const [vehicles, setVehicles] = useState<Vehicle[]>(initialVehicles)
  const [drivers, setDrivers] = useState<Driver[]>(initialDrivers)
  const [deliveries, setDeliveries] = useState<Delivery[]>(initialDeliveries)
  const [routes, setRoutes] = useState<RouteDispatch[]>(initialRoutes)
  const [warehouseLocations, setWarehouseLocations] = useState<WarehouseLocation[]>(
    initialWarehouseLocations
  )
  const [inventory, setInventory] = useState<InventoryItem[]>(initialInventoryItems)
  const [movements, setMovements] = useState<WarehouseMovement[]>(
    initialWarehouseMovements
  )

  // Estados dos Modais
  const [selectedDeliveryForTracking, setSelectedDeliveryForTracking] = useState<Delivery | null>(null)
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false)
  const [isNewDispatchModalOpen, setIsNewDispatchModalOpen] = useState(false)
  const [isNewVehicleModalOpen, setIsNewVehicleModalOpen] = useState(false)
  const [isGroqModalOpen, setIsGroqModalOpen] = useState(false)
  const [auditReport, setAuditReport] = useState<GroqAuditReport | null>(null)

  // Auditoria Contínua de Risco e Vencimentos (Groq)
  useEffect(() => {
    runFleetComplianceAudit(vehicles, drivers).then(setAuditReport)
  }, [vehicles, drivers])

  // Contadores para alertas e badges
  const pendingDeliveries = deliveries.filter((d) => d.status === 'pendente')
  const occurrencesCount = deliveries.filter((d) => d.status === 'ocorrencia').length
  const criticalComplianceCount =
    auditReport?.alerts.filter((a) => a.severity === 'critico' || a.severity === 'alto').length || 0

  // Handlers de Ações
  const handleOpenTrackingModal = (delivery: Delivery) => {
    setSelectedDeliveryForTracking(delivery)
    setIsTrackingModalOpen(true)
  }

  const handleUpdateDeliveryStatus = (
    deliveryId: string,
    newStatus: DeliveryStatus,
    reason?: string,
    podUrl?: string
  ) => {
    setDeliveries((prev) =>
      prev.map((d) => {
        if (d.id === deliveryId) {
          return {
            ...d,
            status: newStatus,
            occurrenceReason: reason || d.occurrenceReason,
            podReceived: newStatus === 'entregue' ? true : d.podReceived,
            podPhotoUrl: podUrl || d.podPhotoUrl,
            deliveredAt:
              newStatus === 'entregue' ? new Date().toISOString() : d.deliveredAt,
          }
        }
        return d
      })
    )

    // Atualiza também no modal se estiver aberto
    if (selectedDeliveryForTracking?.id === deliveryId) {
      setSelectedDeliveryForTracking((prev) =>
        prev
          ? {
              ...prev,
              status: newStatus,
              occurrenceReason: reason || prev.occurrenceReason,
              podReceived: newStatus === 'entregue' ? true : prev.podReceived,
              podPhotoUrl: podUrl || prev.podPhotoUrl,
              deliveredAt:
                newStatus === 'entregue' ? new Date().toISOString() : prev.deliveredAt,
            }
          : null
      )
    }
  }

  const handleAddTrackingCheckpoint = (
    deliveryId: string,
    checkpoint: Omit<TrackingCheckpoint, 'id'>
  ) => {
    const newCheckpoint: TrackingCheckpoint = {
      ...checkpoint,
      id: `chk-${Date.now()}`,
    }

    setDeliveries((prev) =>
      prev.map((d) => {
        if (d.id === deliveryId) {
          const currentHistory = d.trackingHistory || []
          return {
            ...d,
            trackingHistory: [...currentHistory, newCheckpoint],
          }
        }
        return d
      })
    )

    if (selectedDeliveryForTracking?.id === deliveryId) {
      setSelectedDeliveryForTracking((prev) => {
        if (!prev) return null
        const currentHistory = prev.trackingHistory || []
        return {
          ...prev,
          trackingHistory: [...currentHistory, newCheckpoint],
        }
      })
    }
  }

  const handleUpdateVehicleStatus = (vehicleId: string, status: VehicleStatus) => {
    setVehicles((prev) =>
      prev.map((v) => (v.id === vehicleId ? { ...v, status } : v))
    )
  }

  const handleAddVehicle = (newVehicle: Vehicle) => {
    setVehicles((prev) => [newVehicle, ...prev])
  }

  const handleAddDeliveryFromFiscal = (newDelivery: Delivery) => {
    setDeliveries((prev) => [newDelivery, ...prev])
  }

  const handleUpdateDeliveryFiscalProof = (deliveryId: string, proof: FiscalDeliveryProof) => {
    setDeliveries((prev) =>
      prev.map((d) => (d.id === deliveryId ? { ...d, fiscalProof: proof } : d))
    )
    if (selectedDeliveryForTracking?.id === deliveryId) {
      setSelectedDeliveryForTracking((prev) =>
        prev ? { ...prev, fiscalProof: proof } : null
      )
    }
  }

  const handleCreateRoute = (newRoute: RouteDispatch, deliveryIds: string[]) => {
    setRoutes((prev) => [newRoute, ...prev])

    // Atualiza as entregas associadas para "em_transito"
    setDeliveries((prev) =>
      prev.map((d) => {
        if (deliveryIds.includes(d.id)) {
          return {
            ...d,
            status: 'em_transito',
            assignedRouteId: newRoute.id,
            assignedVehiclePlate: newRoute.vehiclePlate,
            assignedDriverName: newRoute.driverName,
          }
        }
        return d
      })
    )

    // Atualiza o veículo alocado para "em_rota" com carga
    setVehicles((prev) =>
      prev.map((v) => {
        if (v.plate === newRoute.vehiclePlate) {
          return {
            ...v,
            status: 'em_rota',
            currentLoadKg: newRoute.totalWeightKg,
            currentLoadM3: newRoute.totalVolumeM3,
            currentDriverName: newRoute.driverName,
          }
        }
        return v
      })
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      {/* Top Header */}
      <Header
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        occurrencesCount={occurrencesCount}
        onOpenGroqModal={() => setCurrentTab('ai_copilot')}
        complianceAlertsCount={criticalComplianceCount}
        deliveries={deliveries}
        vehicles={vehicles}
        routes={routes}
        drivers={drivers}
        onOpenTrackingModal={handleOpenTrackingModal}
        onNavigateTab={(tab) => setCurrentTab(tab)}
      />

      <div className="flex-1 flex flex-col md:flex-row">
        {/* Barra Lateral / Navegação */}
        <Sidebar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          pendingDeliveriesCount={pendingDeliveries.length}
          occurrencesCount={occurrencesCount}
          complianceAlertsCount={criticalComplianceCount}
        />

        {/* Área Principal de Conteúdo */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full overflow-y-auto">
          {currentTab === 'dashboard' && (
            <DashboardModule
              vehicles={vehicles}
              deliveries={deliveries}
              routes={routes}
              warehouseLocations={warehouseLocations}
              onNavigate={(tab) => setCurrentTab(tab as NavTab)}
              onOpenNewDispatch={() => setIsNewDispatchModalOpen(true)}
              onOpenGroqModal={() => setCurrentTab('ai_copilot')}
              auditReport={auditReport}
            />
          )}

          {currentTab === 'ai_copilot' && (
            <AiCopilotModule
              vehicles={vehicles}
              drivers={drivers}
              deliveries={deliveries}
              routes={routes}
              inventory={inventory}
              auditReport={auditReport}
              onUpdateAuditReport={setAuditReport}
            />
          )}

          {currentTab === 'routing' && (
            <RoutingDeliveryModule
              deliveries={deliveries}
              routes={routes}
              vehicles={vehicles}
              onOpenTrackingModal={handleOpenTrackingModal}
              onUpdateDeliveryStatus={handleUpdateDeliveryStatus}
              onOpenNewDispatch={() => setIsNewDispatchModalOpen(true)}
            />
          )}

          {currentTab === 'deliveries' && (
            <RoutingDeliveryModule
              deliveries={deliveries}
              routes={routes}
              vehicles={vehicles}
              onOpenTrackingModal={handleOpenTrackingModal}
              onUpdateDeliveryStatus={handleUpdateDeliveryStatus}
              onOpenNewDispatch={() => setIsNewDispatchModalOpen(true)}
            />
          )}

          {currentTab === 'fleet' && (
            <FleetModule
              vehicles={vehicles}
              drivers={drivers}
              onUpdateVehicleStatus={handleUpdateVehicleStatus}
              onOpenNewVehicleModal={() => setIsNewVehicleModalOpen(true)}
              onOpenGroqModal={() => setCurrentTab('ai_copilot')}
            />
          )}

          {currentTab === 'warehouse' && (
            <WarehouseModule
              locations={warehouseLocations}
              inventory={inventory}
              movements={movements}
            />
          )}

          {currentTab === 'fiscal_acbr' && (
            <AcbrFiscalModule
              deliveries={deliveries}
              routes={routes}
              onAddDelivery={handleAddDeliveryFromFiscal}
              onUpdateDeliveryFiscalProof={handleUpdateDeliveryFiscalProof}
              onOpenTrackingModal={handleOpenTrackingModal}
            />
          )}
        </main>
      </div>

      {/* Modais Globais */}
      <GroqComplianceModal
        isOpen={isGroqModalOpen}
        onClose={() => setIsGroqModalOpen(false)}
        vehicles={vehicles}
        drivers={drivers}
        auditReport={auditReport}
        onUpdateAuditReport={setAuditReport}
      />

      <TrackingModal
        delivery={selectedDeliveryForTracking}
        isOpen={isTrackingModalOpen}
        onClose={() => setIsTrackingModalOpen(false)}
        onUpdateStatus={handleUpdateDeliveryStatus}
        onAddTrackingCheckpoint={handleAddTrackingCheckpoint}
        onUpdateFiscalProof={handleUpdateDeliveryFiscalProof}
      />

      <NewDispatchModal
        isOpen={isNewDispatchModalOpen}
        onClose={() => setIsNewDispatchModalOpen(false)}
        vehicles={vehicles}
        drivers={drivers}
        pendingDeliveries={pendingDeliveries}
        onCreateRoute={handleCreateRoute}
      />

      <NewVehicleModal
        isOpen={isNewVehicleModalOpen}
        onClose={() => setIsNewVehicleModalOpen(false)}
        onAddVehicle={handleAddVehicle}
      />
    </div>
  )
}

export default App
