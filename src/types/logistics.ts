export type VehicleType = 'Fiorino / Van' | 'VUC (3/4)' | 'Toco' | 'Truck' | 'Carreta'
export type VehicleStatus = 'disponivel' | 'em_rota' | 'manutencao'

export interface Vehicle {
  id: string
  plate: string
  model: string
  brand: string
  year: number
  type: VehicleType
  maxWeightKg: number
  maxVolumeM3: number
  odometerKm: number
  nextMaintenanceKm: number
  status: VehicleStatus
  currentDriverId?: string
  currentDriverName?: string
  currentLoadKg: number
  currentLoadM3: number
  // Documentos e conformidade ANTT / Detran
  crlvValidUntil: string
  insuranceExpiry: string
  anttRegisterValidUntil: string
  tiresStatus?: 'bom' | 'atencao' | 'troca_urgente'
}

export type DriverStatus = 'disponivel' | 'em_rota' | 'folga' | 'afastado'

export interface Driver {
  id: string
  name: string
  cnh: string
  cnhCategory: string
  cnhExpiry: string
  toxicExamValidUntil: string
  asoExpiry: string // Atestado de Saúde Ocupacional
  moppExpiry?: string // Curso de Cargas Perigosas (MOPP)
  phone: string
  vehicleAssignedPlate?: string
  status: DriverStatus
  completedDeliveriesThisMonth: number
  rating: number
}

export interface ComplianceAlert {
  id: string
  category: 'cnh' | 'toxicologico' | 'veiculo_documento' | 'manutencao' | 'antt'
  severity: 'critico' | 'alto' | 'medio' | 'baixo'
  targetName: string
  title: string
  description: string
  daysUntilExpiry?: number
  actionRecommended: string
}

export interface GroqAuditReport {
  overallScore: number
  overallRiskLevel: 'baixo' | 'moderado' | 'critico'
  summary: string
  alerts: ComplianceAlert[]
  timestamp: string
  modelUsed: string
}

export type DeliveryStatus = 'pendente' | 'agrupado' | 'em_transito' | 'entregue' | 'ocorrencia'

export interface TrackingCheckpoint {
  id: string
  timestamp: string // Ex: '2026-11-26 09:15'
  title: string // Ex: 'Carga expedida e em trânsito'
  description?: string // Ex: 'Veículo passou pelo posto fiscal da rodovia'
  location?: string // Ex: 'Cajamar - Rod. Anhanguera Km 38'
  status: DeliveryStatus
  updatedBy: string // Ex: 'Operação DUNA' ou 'Carlos Mendes'
}

export interface Delivery {
  id: string
  trackingCode: string
  invoiceNumber: string // NF-e
  cteNumber?: string // CT-e
  clientSender: string
  recipientName: string
  recipientPhone: string
  address: string
  neighborhood: string
  city: string
  state: string
  cep: string
  weightKg: number
  volumeM3: number
  packagesCount: number
  totalValue: number
  freightValue: number
  status: DeliveryStatus
  assignedRouteId?: string
  assignedVehiclePlate?: string
  assignedDriverName?: string
  createdAt: string
  estimatedDeliveryDate: string
  departureTime?: string // Horário em que a carga saiu da base/CD
  estimatedArrival?: string // Previsão de chegada pela rota traçada
  routeDurationHours?: number // Duração prevista da viagem em horas
  trackingHistory?: TrackingCheckpoint[] // Histórico cronológico de marcos manuais
  deliveredAt?: string
  podReceived?: boolean
  podPhotoUrl?: string
  occurrenceReason?: string
  notes?: string
  // Integração Fiscal ACBr API (NF-e, CT-e e Comprovante de Entrega SEFAZ)
  nfeKey?: string // Chave de acesso de 44 dígitos da NF-e
  xmlImported?: boolean
  fiscalProof?: FiscalDeliveryProof
}

export interface FiscalDeliveryProof {
  protocolNumber: string // Protocolo de autorização do evento SEFAZ (ex: 135260018921472)
  registeredAt: string
  sefazStatus: 'autorizado' | 'pendente' | 'rejeitado'
  hashSha1: string
  recipientName: string
  recipientDoc: string
  latitude?: number
  longitude?: number
  proofImageUrl?: string
  acbrMessage?: string
}

export interface ParsedFiscalNFe {
  key: string
  number: string
  series: string
  issueDate: string
  emitter: {
    name: string
    cnpj: string
    state: string
    city: string
  }
  recipient: {
    name: string
    cnpjCpf: string
    address: string
    neighborhood: string
    city: string
    state: string
    cep: string
    phone?: string
  }
  volumes: number
  grossWeightKg: number
  netWeightKg: number
  volumeM3: number
  totalProductsValue: number
  totalInvoiceValue: number
  items: Array<{
    code: string
    description: string
    ncm: string
    quantity: number
    unit: string
    unitPrice: number
    totalPrice: number
  }>
}

export type RouteStatus = 'planejamento' | 'em_carregamento' | 'em_rota' | 'finalizada'

export interface RouteDispatch {
  id: string
  code: string // Ex: ROTA-SP-04
  title: string
  vehiclePlate: string
  vehicleType: VehicleType
  driverName: string
  driverPhone: string
  departureDate: string
  status: RouteStatus
  region: string
  deliveryIds: string[]
  totalStops: number
  completedStops: number
  totalWeightKg: number
  maxWeightCapacityKg: number
  totalVolumeM3: number
  maxVolumeCapacityM3: number
  totalFreightValue: number
  estimatedDistanceKm: number
}

export type WarehouseZoneType = 'picking' | 'pulmao' | 'cross_docking' | 'avaria'

export interface WarehouseLocation {
  id: string
  code: string // A-01-02-P (Rua A, Módulo 01, Nível 02, Posição P)
  hall: string
  aisle: string
  level: number
  type: WarehouseZoneType
  capacityM3: number
  occupiedM3: number
  isOccupied: boolean
  currentSku?: string
  currentProductName?: string
  currentQuantity?: number
}

export interface InventoryItem {
  id: string
  sku: string
  barcode: string
  name: string
  category: string
  locationCode: string
  quantity: number
  minQuantity: number
  weightUnitKg: number
  volumeUnitM3: number
  unitPrice: number
  lastUpdated: string
}

export interface WarehouseMovement {
  id: string
  date: string
  type: 'entrada' | 'saida' | 'transferencia' | 'cross_docking'
  sku: string
  productName: string
  quantity: number
  fromLocation?: string
  toLocation?: string
  invoiceRef?: string
  operator: string
}
