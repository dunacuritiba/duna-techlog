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
import {
  CheckCircle2,
  Clock,
  MapPin,
  Truck,
  FileText,
  AlertTriangle,
  Copy,
  Camera,
  Plus,
  Compass,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react'
import { Delivery, DeliveryStatus, TrackingCheckpoint, FiscalDeliveryProof } from '@/types/logistics'
import { transmitFiscalDeliveryProof } from '@/services/acbrService'
import { formatCurrency, formatWeight, formatVolume, cn } from '@/lib/utils'

interface TrackingModalProps {
  delivery: Delivery | null
  isOpen: boolean
  onClose: () => void
  onUpdateStatus: (
    deliveryId: string,
    status: DeliveryStatus,
    reason?: string,
    podUrl?: string
  ) => void
  onAddTrackingCheckpoint?: (
    deliveryId: string,
    checkpoint: Omit<TrackingCheckpoint, 'id'>
  ) => void
  onUpdateFiscalProof?: (deliveryId: string, proof: FiscalDeliveryProof) => void
}

export const TrackingModal: React.FC<TrackingModalProps> = ({
  delivery,
  isOpen,
  onClose,
  onUpdateStatus,
  onAddTrackingCheckpoint,
  onUpdateFiscalProof,
}) => {
  const [occurrenceText, setOccurrenceText] = useState('')
  const [showOccurrenceInput, setShowOccurrenceInput] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [isTransmittingFiscal, setIsTransmittingFiscal] = useState(false)

  // Estados para o formulário de atualização manual de marco
  const [showAddCheckpoint, setShowAddCheckpoint] = useState(false)
  const [manualTitle, setManualTitle] = useState('Em Trânsito na Rodovia')
  const [manualLocation, setManualLocation] = useState('Rodovia Anhanguera - km 52')
  const [manualDescription, setManualDescription] = useState('Veículo trafegando em velocidade normal dentro da rota planejada.')
  const [manualStatus, setManualStatus] = useState<DeliveryStatus>('em_transito')

  if (!delivery) return null

  // Cálculos de Viagem (Sem GPS • Estimativa Manual e Cronológica)
  const departureDate = delivery.departureTime || '2026-11-26 08:30'
  const estimatedArrival = delivery.estimatedArrival || '2026-11-26 15:45'

  // Cálculo do tempo decorrido desde a saída
  const calculateTravelTime = () => {
    try {
      const depDate = new Date(departureDate.replace(' ', 'T'))
      const now = new Date()
      const diffMs = Math.max(0, now.getTime() - depDate.getTime())
      const hours = Math.floor(diffMs / (1000 * 60 * 60))
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
      if (hours === 0 && minutes === 0) return 'Recém despachado'
      return `${hours}h ${minutes}min de viagem`
    } catch {
      return '4h 15min de viagem'
    }
  }

  const travelTimeText = calculateTravelTime()

  // Marcos da carga (histórico persistido ou inicial)
  const checkpoints: TrackingCheckpoint[] = delivery.trackingHistory && delivery.trackingHistory.length > 0
    ? delivery.trackingHistory
    : [
        {
          id: 'chk-default-1',
          timestamp: departureDate,
          title: 'Saída do CD Cajamar',
          description: 'Carga conferida, romaneio emitido e caminhão liberado para a rota.',
          location: 'CD Cajamar - SP',
          status: 'em_transito',
          updatedBy: 'Coordenação DUNA',
        },
        {
          id: 'chk-default-2',
          timestamp: '2026-11-26 11:20',
          title: 'Passagem em Trânsito / Posto Rodoviário',
          description: 'Deslocamento fluindo sem retenções fiscais.',
          location: 'São Paulo - Rodovia dos Bandeirantes',
          status: 'em_transito',
          updatedBy: delivery.assignedDriverName || 'Motorista em Rota',
        },
      ]

  const handleCopyTrackingLink = () => {
    navigator.clipboard.writeText(`https://rastreio.duna-techlog.app/${delivery.trackingCode}`)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2000)
  }

  const handleSaveOccurrence = () => {
    if (!occurrenceText.trim()) return
    onUpdateStatus(delivery.id, 'ocorrencia', occurrenceText)
    setShowOccurrenceInput(false)
    setOccurrenceText('')
    onClose()
  }

  const handleSimulateDeliveryPOD = () => {
    onUpdateStatus(
      delivery.id,
      'entregue',
      undefined,
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80'
    )
    onClose()
  }

  const handleTransmitFiscalProof = async () => {
    if (!delivery) return
    setIsTransmittingFiscal(true)
    try {
      const proof = await transmitFiscalDeliveryProof(
        delivery.nfeKey || '35261112345678000199550010000451921004519208',
        {
          recipientName: delivery.recipientName,
          recipientDoc: '38.992.109/0001-44',
          proofImageUrl: delivery.podPhotoUrl,
          latitude: -23.5614,
          longitude: -46.6559,
        }
      )
      if (onUpdateFiscalProof) {
        onUpdateFiscalProof(delivery.id, proof)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setIsTransmittingFiscal(false)
    }
  }

  // Adicionar novo marco manual de rastreamento
  const handleSaveManualCheckpoint = (e: React.FormEvent) => {
    e.preventDefault()
    if (!manualTitle.trim()) return

    const nowStr = new Date()
      .toLocaleString('pt-BR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
      .replace(',', '')

    if (onAddTrackingCheckpoint) {
      onAddTrackingCheckpoint(delivery.id, {
        timestamp: nowStr,
        title: manualTitle.trim(),
        location: manualLocation.trim() || undefined,
        description: manualDescription.trim() || undefined,
        status: manualStatus,
        updatedBy: 'Operador DUNA (Coordenação)',
      })
    }

    if (manualStatus !== delivery.status) {
      onUpdateStatus(delivery.id, manualStatus)
    }

    setShowAddCheckpoint(false)
    setManualDescription('')
  }

  const quickPresets = [
    { title: 'Saída da Filial / CD', location: 'CD Cajamar - SP', status: 'em_transito' as DeliveryStatus },
    { title: 'Em Trânsito na Rodovia', location: 'Rodovia Anhanguera km 60', status: 'em_transito' as DeliveryStatus },
    { title: 'Passagem em Posto Fiscal', location: 'Posto Fiscal Jundiaí', status: 'em_transito' as DeliveryStatus },
    { title: 'Parada Descanso / Almoço', location: 'Posto de Serviços Rodovia', status: 'em_transito' as DeliveryStatus },
    { title: 'Chegada no Destino / Pátio', location: `${delivery.city} - ${delivery.neighborhood}`, status: 'em_transito' as DeliveryStatus },
    { title: 'Aguardando Doca para Descarga', location: delivery.city, status: 'em_transito' as DeliveryStatus },
  ]

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl border border-border bg-card shadow-xs flex items-center justify-center text-primary shrink-0">
              <Compass className="h-5 w-5 text-orange-500" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="font-mono text-xs">
                    {delivery.trackingCode}
                  </Badge>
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
                    withDot
                  >
                    {delivery.status.toUpperCase()}
                  </Badge>
                </div>
              </div>
              <DialogTitle className="text-lg font-semibold text-foreground mt-1 truncate">
                {delivery.invoiceNumber} • {delivery.recipientName}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {delivery.address}, {delivery.neighborhood} - {delivery.city}/{delivery.state} (CEP: {delivery.cep})
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          {/* PAINEL DE CRONOGRAMA & VIAGEM (SEM GPS • ATUALIZAÇÃO MANUAL) */}
          <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-orange-500" />
                Painel da Viagem & Previsão da Rota
              </span>
              <Badge variant="outline" size="sm" className="font-mono text-[10px] text-orange-600 dark:text-orange-400 border-orange-500/40">
                Rastreio Manual
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-muted/40 border border-border space-y-1">
                <span className="text-muted-foreground text-[10px] font-medium uppercase tracking-wider block">
                  Quando Saiu
                </span>
                <strong className="text-foreground text-xs font-mono block">
                  {departureDate}
                </strong>
                <span className="text-[10px] text-muted-foreground">CD Cajamar / Filial Principal</span>
              </div>

              <div className="p-3 rounded-lg bg-orange-50/60 dark:bg-orange-950/20 border border-orange-200/80 dark:border-orange-900/50 space-y-1">
                <span className="text-orange-900/80 dark:text-orange-300/80 text-[10px] font-medium uppercase tracking-wider block">
                  Tempo de Viagem Atual
                </span>
                <strong className="text-orange-600 dark:text-orange-400 text-xs font-mono block">
                  {travelTimeText}
                </strong>
                <span className="text-[10px] text-orange-800/80 dark:text-orange-400/80">
                  {delivery.status === 'entregue' ? 'Carga finalizada no destino' : 'Caminhão em deslocamento'}
                </span>
              </div>

              <div className="p-3 rounded-lg bg-muted/40 border border-border space-y-1">
                <span className="text-muted-foreground text-[10px] font-medium uppercase tracking-wider block">
                  Previsão de Chegada (ETA)
                </span>
                <strong className="text-foreground text-xs font-mono block">
                  {estimatedArrival}
                </strong>
                <span className="text-[10px] text-muted-foreground">Conforme rota traçada</span>
              </div>
            </div>
          </div>

          {/* HISTÓRICO DA CARGA / MARCOS DA VIAGEM (TIMELINE) */}
          <div className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-orange-500" />
                  Histórico & Linha do Tempo da Carga
                </h4>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Atualizações manuais da rota registradas pela equipe e pelo motorista.
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAddCheckpoint(!showAddCheckpoint)}
                className="h-8 text-xs gap-1.5 border-orange-500/40 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/30 shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                {showAddCheckpoint ? 'Ocultar Formulário' : 'Novo Marco Manual'}
              </Button>
            </div>

            {/* FORMULÁRIO DE NOVA ATUALIZAÇÃO MANUAL */}
            {showAddCheckpoint && (
              <form onSubmit={handleSaveManualCheckpoint} className="p-3.5 rounded-xl border border-orange-300 dark:border-orange-800 bg-orange-50/40 dark:bg-orange-950/20 space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-orange-950 dark:text-orange-200">
                    Registrar Nova Posição / Marco Operacional
                  </span>
                  <span className="text-[10px] text-orange-800/80 dark:text-orange-300/80">
                    Sem GPS • Atualização Imediata
                  </span>
                </div>

                {/* Botões de Predefinição Rápida */}
                <div>
                  <span className="text-[10px] text-muted-foreground block mb-1.5">
                    Sugestões Rápidas de Marco:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {quickPresets.map((preset, pIdx) => (
                      <button
                        type="button"
                        key={pIdx}
                        onClick={() => {
                          setManualTitle(preset.title)
                          setManualLocation(preset.location)
                          setManualStatus(preset.status)
                        }}
                        className="text-[10px] px-2 py-1 rounded-md border border-orange-300 dark:border-orange-800 bg-card hover:bg-orange-100 dark:hover:bg-orange-900/40 text-foreground transition-colors cursor-pointer"
                      >
                        {preset.title}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold">Título do Evento</Label>
                    <Input
                      value={manualTitle}
                      onChange={(e) => setManualTitle(e.target.value)}
                      placeholder="Ex: Passagem em pedágio / rodovia"
                      className="h-8 text-xs bg-card"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold">Localização Informada</Label>
                    <Input
                      value={manualLocation}
                      onChange={(e) => setManualLocation(e.target.value)}
                      placeholder="Ex: Rodovia Anhanguera km 60"
                      className="h-8 text-xs bg-card"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold">Observações / Detalhes</Label>
                  <Input
                    value={manualDescription}
                    onChange={(e) => setManualDescription(e.target.value)}
                    placeholder="Ex: Parada rápida para abastecimento e conferência dos lacres do caminhão."
                    className="h-8 text-xs bg-card"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1 border-t border-orange-200/80 dark:border-orange-800/60">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => setShowAddCheckpoint(false)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    className="h-8 text-xs shadow-xs"
                  >
                    Salvar no Histórico
                  </Button>
                </div>
              </form>
            )}

            {/* TIMELINE DE MARCOS */}
            <div className="space-y-0 pt-2 pl-1">
              {checkpoints.map((chk, idx) => (
                <div
                  key={chk.id || idx}
                  className="relative pl-6 pb-4 border-l-2 border-orange-200 dark:border-orange-900/60 last:border-l-transparent last:pb-1"
                >
                  {/* Ponto / Ícone na Linha do Tempo */}
                  <div className="absolute -left-[9px] top-0.5 h-4 w-4 rounded-full bg-card border-2 border-orange-500 flex items-center justify-center shadow-xs">
                    <div className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-foreground">
                        {chk.title}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                        {chk.timestamp}
                      </span>
                    </div>

                    {chk.location && (
                      <div className="flex items-center gap-1 text-[11px] text-orange-600 dark:text-orange-400 font-medium">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span>{chk.location}</span>
                      </div>
                    )}

                    {chk.description && (
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {chk.description}
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-1 text-[10px] text-muted-foreground">
                      <span>Registrado por: <strong className="text-foreground">{chk.updatedBy || 'Operador DUNA'}</strong></span>
                      <Badge
                        variant={
                          chk.status === 'entregue'
                            ? 'success'
                            : chk.status === 'ocorrencia'
                            ? 'destructive'
                            : 'warning'
                        }
                        size="sm"
                        className="text-[9px] py-0 px-1.5"
                      >
                        {chk.status.toUpperCase()}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Dados da Carga e Frete */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-xl bg-muted/40 border border-border">
            <div>
              <span className="text-muted-foreground block text-[10px] uppercase tracking-wider">Peso Total</span>
              <strong className="text-foreground text-sm">{formatWeight(delivery.weightKg)}</strong>
            </div>
            <div>
              <span className="text-muted-foreground block text-[10px] uppercase tracking-wider">Cubagem</span>
              <strong className="text-foreground text-sm">{formatVolume(delivery.volumeM3)}</strong>
            </div>
            <div>
              <span className="text-muted-foreground block text-[10px] uppercase tracking-wider">Volumes</span>
              <strong className="text-foreground text-sm">{delivery.packagesCount} volumes</strong>
            </div>
            <div>
              <span className="text-muted-foreground block text-[10px] uppercase tracking-wider">Valor do Frete</span>
              <strong className="text-primary text-sm">{formatCurrency(delivery.freightValue)}</strong>
            </div>
          </div>

          {/* Motorista & Veículo Alocado */}
          {delivery.assignedDriverName && (
            <div className="flex items-center justify-between p-3 rounded-xl border border-orange-200/80 bg-orange-50/40 dark:bg-orange-950/20 dark:border-orange-900/40 text-xs">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-orange-600 dark:text-orange-400 shrink-0" />
                <div>
                  <p className="font-semibold text-foreground">
                    Veículo: {delivery.assignedVehiclePlate} • Motorista: {delivery.assignedDriverName}
                  </p>
                  <p className="text-muted-foreground text-[11px]">Rota de Transporte Ativa vinculada ao romaneio</p>
                </div>
              </div>
            </div>
          )}

          {/* Comprovante Digital de Entrega (POD / Canhoto) */}
          {delivery.status === 'entregue' && (
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20 dark:border-emerald-900/50 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold">
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Comprovante Digital de Entrega (POD Validado)</span>
                </div>
                <span className="text-[11px] text-muted-foreground font-mono">
                  Entregue: {delivery.deliveredAt?.slice(0, 16).replace('T', ' ')}
                </span>
              </div>

              <p className="text-xs text-muted-foreground">
                Assinado no ato da entrega. Canhoto digitalizado anexado ao sistema:
              </p>

              <div className="flex items-center gap-4 p-2 bg-card border rounded-lg">
                <div className="h-20 w-28 bg-muted rounded border overflow-hidden shrink-0 flex items-center justify-center">
                  <img
                    src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80"
                    alt="Canhoto Assinado"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="space-y-1 text-[11px]">
                  <p className="font-semibold text-foreground">Canhoto NF-e Assinado Digitalmente</p>
                  <p className="text-muted-foreground">{delivery.notes || 'Recebedor identificado com documento'}</p>
                  <Badge variant="success" className="text-[10px]">
                    Validação Concluída no Destino
                  </Badge>
                </div>
              </div>

              {/* Homologação Fiscal SEFAZ via ACBr API (Evento 110110) */}
              {delivery.fiscalProof ? (
                <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4" />
                      Comprovante Homologado na SEFAZ via ACBr API
                    </span>
                    <Badge variant="outline" size="sm" className="font-mono text-[10px] border-emerald-500/50 text-emerald-400">
                      Prot: {delivery.fiscalProof.protocolNumber}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground font-mono truncate">
                    Hash SHA-1: {delivery.fiscalProof.hashSha1}
                  </p>
                </div>
              ) : (
                <div className="p-3 rounded-xl border border-dashed border-orange-500/40 bg-orange-500/5 flex items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-foreground flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-orange-500" />
                      Comprovante Fiscal SEFAZ (ACBr API)
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Transmitir evento oficial 110110 para vincular o canhoto à NF-e na SEFAZ.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={handleTransmitFiscalProof}
                    disabled={isTransmittingFiscal}
                    className="h-8 gap-1.5 bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs shrink-0 shadow-xs"
                  >
                    <span>{isTransmittingFiscal ? 'Homologando...' : 'Homologar na SEFAZ'}</span>
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Ocorrência Registrada */}
          {delivery.status === 'ocorrencia' && (
            <div className="p-3 rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900/50 space-y-1">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold">
                <AlertTriangle className="h-4 w-4" />
                <span>Ocorrência Operacional</span>
              </div>
              <p className="text-xs text-amber-900 dark:text-amber-200">{delivery.occurrenceReason}</p>
            </div>
          )}

          {/* Form de Nova Ocorrência (se em aberto) */}
          {showOccurrenceInput && (
            <div className="p-3 border rounded-lg space-y-2 bg-muted/20">
              <Label htmlFor="occurrenceReason" className="text-xs font-semibold">
                Descreva o Motivo da Ocorrência
              </Label>
              <Input
                id="occurrenceReason"
                placeholder="Ex: Destinatário ausente, endereço incompleto, recusa por desacordo..."
                value={occurrenceText}
                onChange={(e) => setOccurrenceText(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowOccurrenceInput(false)}
                >
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleSaveOccurrence}
                  disabled={!occurrenceText.trim()}
                >
                  Registrar Ocorrência
                </Button>
              </div>
            </div>
          )}

          {/* Compartilhamento de Rastreio com Cliente */}
          <div className="p-3 rounded-lg border bg-muted/30 flex items-center justify-between">
            <div className="truncate pr-2">
              <span className="text-[11px] text-muted-foreground block">
                Link de Rastreamento Externo (Para Cliente / WhatsApp)
              </span>
              <span className="font-mono text-xs text-foreground truncate">
                https://rastreio.duna-techlog.app/{delivery.trackingCode}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyTrackingLink}
              className="gap-1 shrink-0 shadow-xs"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedLink ? 'Copiado!' : 'Copiar'}
            </Button>
          </div>
        </div>

        <DialogFooter className="flex flex-col sm:flex-row justify-between gap-2 pt-3 border-t">
          <div className="flex gap-2">
            {delivery.status === 'em_transito' && !showOccurrenceInput && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-amber-600 border-amber-300 hover:bg-amber-50 shadow-xs"
                  onClick={() => setShowOccurrenceInput(true)}
                >
                  <AlertTriangle className="h-3.5 w-3.5 mr-1" />
                  Apontar Ocorrência
                </Button>
                <Button
                  variant="success"
                  size="sm"
                  className="gap-1 shadow-xs"
                  onClick={handleSimulateDeliveryPOD}
                >
                  <Camera className="h-3.5 w-3.5" />
                  Concluir com Canhoto (POD)
                </Button>
              </>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={onClose} className="shadow-xs">
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
