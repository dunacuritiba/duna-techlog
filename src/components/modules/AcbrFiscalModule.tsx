import React, { useState, useEffect } from 'react'
import {
  FileText,
  FileCheck,
  ShieldCheck,
  Upload,
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink,
  RefreshCw,
  Search,
  Plus,
  Truck,
  Building2,
  Receipt,
  Download,
  Barcode,
  QrCode,
  MapPin,
  Calendar,
  Layers,
  ArrowRight,
  Send,
  Eye,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Delivery,
  RouteDispatch,
  ParsedFiscalNFe,
  FiscalDeliveryProof,
} from '@/types/logistics'
import {
  getAcbrConfig,
  authenticateAcbr,
  parseNFeXml,
  convertNFeToDelivery,
  transmitFiscalDeliveryProof,
  validateNFeKey,
  generateSampleNFeXml,
  AcbrConfig,
  AcbrAuthToken,
} from '@/services/acbrService'
import { DamdfeModal } from '@/components/modules/DamdfeModal'
import { formatCurrency, formatWeight, formatVolume, cn } from '@/lib/utils'

interface AcbrFiscalModuleProps {
  deliveries: Delivery[]
  routes: RouteDispatch[]
  onAddDelivery: (delivery: Delivery) => void
  onUpdateDeliveryFiscalProof: (deliveryId: string, proof: FiscalDeliveryProof) => void
  onOpenTrackingModal?: (delivery: Delivery) => void
}

type FiscalSubTab = 'import_nfe' | 'proofs_sefaz' | 'mdfe_manifest' | 'key_validator'

export const AcbrFiscalModule: React.FC<AcbrFiscalModuleProps> = ({
  deliveries,
  routes,
  onAddDelivery,
  onUpdateDeliveryFiscalProof,
  onOpenTrackingModal,
}) => {
  const [activeTab, setActiveTab] = useState<FiscalSubTab>('import_nfe')
  const [config, setConfig] = useState<AcbrConfig>(getAcbrConfig())
  const [tokenInfo, setTokenInfo] = useState<AcbrAuthToken | null>(null)
  const [isAuthenticating, setIsAuthenticating] = useState(false)
  const [authStatusMessage, setAuthStatusMessage] = useState<string>('')

  // Estados para Importação de XML
  const [xmlInputText, setXmlInputText] = useState('')
  const [parsedNFe, setParsedNFe] = useState<ParsedFiscalNFe | null>(null)
  const [xmlParseError, setXmlParseError] = useState<string | null>(null)
  const [importedSuccessDelivery, setImportedSuccessDelivery] = useState<Delivery | null>(null)

  // Estados para Validação de Chave
  const [keyToValidate, setKeyToValidate] = useState('35261112345678000199550010000451921004519206')
  const [validationResult, setValidationResult] = useState<any>(null)

  // Estados para Transmissão de Comprovante Fiscal
  const [selectedDeliveryForProof, setSelectedDeliveryForProof] = useState<Delivery | null>(null)
  const [recipientDocInput, setRecipientDocInput] = useState('')
  const [recipientNameInput, setRecipientNameInput] = useState('')
  const [isTransmittingProof, setIsTransmittingProof] = useState(false)
  const [proofTransmissionResult, setProofTransmissionResult] = useState<FiscalDeliveryProof | null>(null)

  // Estados para Visualização do DAMDFE
  const [selectedRouteForDamdfe, setSelectedRouteForDamdfe] = useState<RouteDispatch | null>(null)
  const [isDamdfeModalOpen, setIsDamdfeModalOpen] = useState(false)

  // Autenticação inicial com a ACBr API
  useEffect(() => {
    handleConnectAcbr()
  }, [])

  const handleConnectAcbr = async () => {
    setIsAuthenticating(true)
    setAuthStatusMessage('Conectando ao endpoint Sandbox da ACBr API...')
    try {
      const token = await authenticateAcbr(true)
      setTokenInfo(token)
      setAuthStatusMessage(
        token.isSimulated
          ? 'Conectado ao Ambiente Sandbox ACBr (Simulação de Homologação Ativa)'
          : 'Conectado com Sucesso via OAuth 2.0 (Token ACBr Ativo)'
      )
    } catch (e: any) {
      setAuthStatusMessage('Falha ao autenticar: ' + (e.message || 'Erro de rede'))
    } finally {
      setIsAuthenticating(false)
    }
  }

  // Processar XML
  const handleParseXml = (xmlStr: string) => {
    setXmlParseError(null)
    setImportedSuccessDelivery(null)
    try {
      const parsed = parseNFeXml(xmlStr)
      setParsedNFe(parsed)
      setXmlInputText(xmlStr)
    } catch (err: any) {
      setXmlParseError(err.message || 'Erro ao processar arquivo XML.')
      setParsedNFe(null)
    }
  }

  // Carregar XML de Teste
  const handleLoadSampleXml = () => {
    const sample = generateSampleNFeXml(Math.floor(100000 + Math.random() * 900000).toString())
    handleParseXml(sample)
  }

  // Upload de arquivo XML via input file
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target?.result as string
      handleParseXml(content)
    }
    reader.readAsText(file)
  }

  // Converter e Salvar Entrega
  const handleImportToTMS = () => {
    if (!parsedNFe) return
    const newDelivery = convertNFeToDelivery(parsedNFe)
    onAddDelivery(newDelivery)
    setImportedSuccessDelivery(newDelivery)
  }

  // Validar Chave de Acesso
  const handleValidateKey = () => {
    if (!keyToValidate) return
    const res = validateNFeKey(keyToValidate)
    setValidationResult(res)
  }

  // Transmitir Comprovante de Entrega à SEFAZ
  const handleTransmitProof = async () => {
    if (!selectedDeliveryForProof) return
    setIsTransmittingProof(true)
    setProofTransmissionResult(null)

    try {
      const proof = await transmitFiscalDeliveryProof(
        selectedDeliveryForProof.nfeKey || '35261112345678000199550010000451921004519208',
        {
          recipientName: recipientNameInput || selectedDeliveryForProof.recipientName,
          recipientDoc: recipientDocInput || '38.992.109/0001-44',
          proofImageUrl:
            selectedDeliveryForProof.podPhotoUrl ||
            'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80',
          latitude: -23.5614,
          longitude: -46.6559,
        }
      )

      onUpdateDeliveryFiscalProof(selectedDeliveryForProof.id, proof)
      setProofTransmissionResult(proof)
    } catch (err: any) {
      alert('Erro na transmissão do comprovante: ' + err.message)
    } finally {
      setIsTransmittingProof(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Banner Superior de Integração ACBr API Sandbox */}
      <div className="rounded-2xl border border-orange-500/30 bg-gradient-to-r from-orange-950/20 via-card to-zinc-900/40 p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-400">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-foreground">
                    ACBr API — Gestão de Documentos & Comprovantes Fiscais
                  </h2>
                  <Badge variant="outline" className="border-orange-500/40 text-orange-400 bg-orange-500/10 font-mono text-[11px]">
                    Sandbox Homologação
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Manipulação de NF-e, CT-e, Manifesto MDF-e e Comprovante de Entrega Eletrônico da SEFAZ
                </p>
              </div>
            </div>
          </div>

          {/* Status da Conexão e Credenciais */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="px-3 py-1.5 rounded-lg border border-border bg-background/80 text-xs flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-muted-foreground">Client ID:</span>
              <span className="font-mono font-semibold text-foreground">
                {config.clientId.slice(0, 6)}...{config.clientId.slice(-4)}
              </span>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleConnectAcbr}
              disabled={isAuthenticating}
              className="h-8 gap-1.5 text-xs border-orange-500/30 hover:bg-orange-500/10 text-orange-400"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', isAuthenticating && 'animate-spin')} />
              <span>{isAuthenticating ? 'Autenticando...' : 'Revalidar Token'}</span>
            </Button>
          </div>
        </div>

        {authStatusMessage && (
          <div className="mt-3 text-[11px] text-muted-foreground flex items-center gap-1.5 border-t border-border/50 pt-2.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            <span>{authStatusMessage}</span>
            {tokenInfo && (
              <span className="text-emerald-400 font-mono ml-auto">
                Expira em: {Math.round((tokenInfo.expiresAt - Date.now()) / 60000)} min
              </span>
            )}
          </div>
        )}
      </div>

      {/* Navegação de Abas do Módulo Fiscal */}
      <div className="flex border-b border-border gap-2 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab('import_nfe')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap',
            activeTab === 'import_nfe'
              ? 'border-orange-500 text-orange-600 dark:text-orange-400 bg-orange-500/5'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          <Upload className="h-4 w-4" />
          <span>Importar XML de NF-e</span>
        </button>

        <button
          onClick={() => setActiveTab('proofs_sefaz')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap',
            activeTab === 'proofs_sefaz'
              ? 'border-orange-500 text-orange-600 dark:text-orange-400 bg-orange-500/5'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Comprovantes de Entrega (POD SEFAZ)</span>
        </button>

        <button
          onClick={() => setActiveTab('mdfe_manifest')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap',
            activeTab === 'mdfe_manifest'
              ? 'border-orange-500 text-orange-600 dark:text-orange-400 bg-orange-500/5'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          <Truck className="h-4 w-4" />
          <span>Manifesto de Cargas (MDF-e & CT-e)</span>
        </button>

        <button
          onClick={() => setActiveTab('key_validator')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap',
            activeTab === 'key_validator'
              ? 'border-orange-500 text-orange-600 dark:text-orange-400 bg-orange-500/5'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          <Barcode className="h-4 w-4" />
          <span>Validador de Chave (44 Dígitos)</span>
        </button>
      </div>

      {/* ABA 1: IMPORTAR XML DE NF-E */}
      {activeTab === 'import_nfe' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Coluna Esquerda: Área de Upload e Ações */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-border bg-card p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-foreground">Importar Arquivo XML da NF-e</h3>
                <p className="text-xs text-muted-foreground">
                  Carregue o arquivo XML gerado pelo cliente ou SEFAZ para preencher cubagem, peso e destinatário.
                </p>
              </div>

              {/* Botão de Upload Customizado */}
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-border hover:border-orange-500/60 rounded-xl p-6 text-center cursor-pointer transition-colors bg-muted/10 hover:bg-orange-500/5 group">
                <Upload className="h-8 w-8 text-muted-foreground group-hover:text-orange-500 transition-colors mb-2" />
                <span className="text-xs font-semibold text-foreground">
                  Clique para selecionar arquivo .xml
                </span>
                <span className="text-[11px] text-muted-foreground mt-1">
                  Padrão NF-e v4.00 (SEFAZ Brasil)
                </span>
                <input
                  type="file"
                  accept=".xml"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <div className="flex items-center justify-between gap-2 pt-2">
                <span className="text-xs text-muted-foreground">Ou teste com exemplo:</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLoadSampleXml}
                  className="text-xs border-dashed gap-1.5"
                >
                  <FileText className="h-3.5 w-3.5 text-orange-500" />
                  <span>Carregar NF-e de Exemplo</span>
                </Button>
              </div>

              {/* Colagem Direta de XML */}
              <div className="space-y-1.5 pt-2">
                <Label htmlFor="xmlDirectInput" className="text-xs">
                  Ou cole o texto XML diretamente:
                </Label>
                <textarea
                  id="xmlDirectInput"
                  rows={4}
                  value={xmlInputText}
                  onChange={(e) => handleParseXml(e.target.value)}
                  placeholder="<nfeProc versao='4.00'><NFe>...</NFe></nfeProc>"
                  className="w-full text-[11px] font-mono rounded-lg border border-border bg-muted/30 p-2.5 focus:outline-none focus:ring-1 focus:ring-orange-500 resize-none text-foreground"
                />
              </div>

              {xmlParseError && (
                <div className="p-3 rounded-lg border border-rose-200 bg-rose-50/50 dark:bg-rose-950/20 dark:border-rose-900/40 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{xmlParseError}</span>
                </div>
              )}
            </div>

            {/* Sucesso na Criação da Entrega */}
            {importedSuccessDelivery && (
              <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 space-y-2">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Carga Cadastrada com Sucesso no TMS!</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  A entrega <strong>{importedSuccessDelivery.invoiceNumber}</strong> foi adicionada às cargas pendentes de roteirização.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onOpenTrackingModal?.(importedSuccessDelivery)}
                  className="text-xs border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/15 w-full mt-1"
                >
                  Ver Detalhes do Rastreio
                </Button>
              </div>
            )}
          </div>

          {/* Coluna Direita: Preview dos Dados Fiscais Extraídos */}
          <div className="lg:col-span-7">
            {parsedNFe ? (
              <div className="rounded-xl border border-border bg-card p-5 space-y-5">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                      <span>NF-e Nº {parsedNFe.number}</span>
                      <Badge variant="outline" className="border-orange-500/40 text-orange-400 font-mono text-[10px]">
                        Série {parsedNFe.series}
                      </Badge>
                    </h3>
                    <p className="text-[11px] text-muted-foreground font-mono truncate max-w-md mt-0.5">
                      Chave: {parsedNFe.key}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={handleImportToTMS}
                    className="gap-1.5 bg-orange-600 hover:bg-orange-700 text-white shadow-xs font-semibold text-xs"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Gerar Carga no TMS</span>
                  </Button>
                </div>

                {/* Métricas Principais da Carga */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Valor Total NF</span>
                    <p className="text-sm font-bold text-foreground mt-0.5 font-mono">
                      {formatCurrency(parsedNFe.totalInvoiceValue)}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Peso Bruto</span>
                    <p className="text-sm font-bold text-foreground mt-0.5 font-mono">
                      {formatWeight(parsedNFe.grossWeightKg)}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Volumes</span>
                    <p className="text-sm font-bold text-foreground mt-0.5 font-mono">
                      {parsedNFe.volumes} vol.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Cubagem Estimada</span>
                    <p className="text-sm font-bold text-foreground mt-0.5 font-mono">
                      {formatVolume(parsedNFe.volumeM3)}
                    </p>
                  </div>
                </div>

                {/* Remetente & Destinatário */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg border border-border bg-muted/10 space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <Building2 className="h-3 w-3 text-orange-500" />
                      Emitente / Remetente
                    </span>
                    <p className="font-semibold text-foreground">{parsedNFe.emitter.name}</p>
                    <p className="text-muted-foreground font-mono text-[11px]">{parsedNFe.emitter.cnpj}</p>
                    <p className="text-muted-foreground">{parsedNFe.emitter.city} - {parsedNFe.emitter.state}</p>
                  </div>

                  <div className="p-3.5 rounded-lg border border-border bg-muted/10 space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <MapPin className="h-3 w-3 text-orange-500" />
                      Destinatário / Entrega
                    </span>
                    <p className="font-semibold text-foreground">{parsedNFe.recipient.name}</p>
                    <p className="text-muted-foreground font-mono text-[11px]">{parsedNFe.recipient.cnpjCpf}</p>
                    <p className="text-muted-foreground">{parsedNFe.recipient.address}, {parsedNFe.recipient.neighborhood}</p>
                    <p className="text-muted-foreground">{parsedNFe.recipient.city} - {parsedNFe.recipient.state} (CEP: {parsedNFe.recipient.cep})</p>
                  </div>
                </div>

                {/* Tabela de Produtos / Itens da NF */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-foreground">
                    Itens Fiscais ({parsedNFe.items.length})
                  </span>
                  <div className="border border-border rounded-lg overflow-hidden max-h-48 overflow-y-auto text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-muted/40 text-[11px] text-muted-foreground uppercase">
                        <tr>
                          <th className="p-2">Item</th>
                          <th className="p-2">Qtd</th>
                          <th className="p-2">Un</th>
                          <th className="p-2">Valor Unit.</th>
                          <th className="p-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {parsedNFe.items.map((it, idx) => (
                          <tr key={idx} className="hover:bg-muted/20">
                            <td className="p-2">
                              <p className="font-medium text-foreground">{it.description}</p>
                              <span className="text-[10px] text-muted-foreground font-mono">NCM: {it.ncm}</span>
                            </td>
                            <td className="p-2 font-mono">{it.quantity}</td>
                            <td className="p-2">{it.unit}</td>
                            <td className="p-2 font-mono">{formatCurrency(it.unitPrice)}</td>
                            <td className="p-2 text-right font-mono font-semibold">{formatCurrency(it.totalPrice)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[320px] rounded-xl border border-dashed border-border flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
                <Receipt className="h-10 w-10 text-muted-foreground/50 mb-3" />
                <p className="font-semibold text-foreground text-sm">Nenhum XML de NF-e Carregado</p>
                <p className="text-xs max-w-sm mt-1">
                  Selecione um arquivo XML de NF-e ou clique em "Carregar NF-e de Exemplo" para visualizar os dados fiscais e gerar a carga.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 2: COMPROVANTES DE ENTREGA (POD SEFAZ) */}
      {activeTab === 'proofs_sefaz' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Lista de Entregas Entregues ou em Andamento */}
          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-sm font-bold text-foreground">
              Entregas Prontas para Comprovante Fiscal
            </h3>
            <p className="text-xs text-muted-foreground">
              Selecione uma entrega para homologar o evento 110110 na SEFAZ via ACBr API.
            </p>

            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {deliveries.map((del) => (
                <div
                  key={del.id}
                  onClick={() => {
                    setSelectedDeliveryForProof(del)
                    setRecipientNameInput(del.recipientName)
                    setProofTransmissionResult(del.fiscalProof || null)
                  }}
                  className={cn(
                    'p-3 rounded-xl border transition-all cursor-pointer text-xs space-y-1.5',
                    selectedDeliveryForProof?.id === del.id
                      ? 'border-orange-500 bg-orange-500/10 shadow-xs'
                      : 'border-border bg-card hover:border-border/80 hover:bg-muted/30'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground">{del.invoiceNumber}</span>
                    <Badge
                      variant={del.status === 'entregue' ? 'success' : 'info'}
                      size="sm"
                      className="text-[10px]"
                    >
                      {del.status.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground truncate">{del.recipientName}</p>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                    <span>{del.city} - {del.state}</span>
                    {del.fiscalProof ? (
                      <span className="text-emerald-500 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" /> SEFAZ OK
                      </span>
                    ) : (
                      <span className="text-amber-500 font-semibold">Pendente Transmissão</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Painel de Transmissão e Protocolo */}
          <div className="lg:col-span-7">
            {selectedDeliveryForProof ? (
              <div className="rounded-xl border border-border bg-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      Comprovante de Entrega Eletrônico — SEFAZ (Evento 110110)
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Vinculação oficial do canhoto e geolocalização à NF-e na SEFAZ via ACBr.
                    </p>
                  </div>
                  <Badge variant="outline" className="font-mono text-xs border-orange-500/40 text-orange-400">
                    {selectedDeliveryForProof.invoiceNumber}
                  </Badge>
                </div>

                {/* Status do Comprovante se já transmitido */}
                {proofTransmissionResult ? (
                  <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                        <ShieldCheck className="h-5 w-5" />
                        <span>Evento Homologado na SEFAZ (Código 135)</span>
                      </div>
                      <Badge variant="success" size="sm" className="font-mono text-[10px]">
                        Autorizado
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs bg-background/50 p-3 rounded-lg border border-emerald-500/20">
                      <div>
                        <span className="text-[10px] text-muted-foreground uppercase font-bold">Nº Protocolo SEFAZ</span>
                        <p className="font-mono font-bold text-foreground mt-0.5">
                          {proofTransmissionResult.protocolNumber}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground uppercase font-bold">Data/Hora Registro</span>
                        <p className="font-mono text-foreground mt-0.5">
                          {proofTransmissionResult.registeredAt.slice(0, 16).replace('T', ' ')}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground uppercase font-bold">Recebedor Declarado</span>
                        <p className="font-semibold text-foreground mt-0.5">
                          {proofTransmissionResult.recipientName} ({proofTransmissionResult.recipientDoc})
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground uppercase font-bold">Hash SHA-1 Comprovante</span>
                        <p className="font-mono text-[10px] text-muted-foreground truncate mt-0.5">
                          {proofTransmissionResult.hashSha1}
                        </p>
                      </div>
                    </div>

                    <p className="text-[11px] text-muted-foreground">
                      {proofTransmissionResult.acbrMessage}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="recName" className="text-xs">Nome do Recebedor</Label>
                        <Input
                          id="recName"
                          value={recipientNameInput}
                          onChange={(e) => setRecipientNameInput(e.target.value)}
                          placeholder="Nome de quem recebeu"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="recDoc" className="text-xs">Documento (CPF / RG)</Label>
                        <Input
                          id="recDoc"
                          value={recipientDocInput}
                          onChange={(e) => setRecipientDocInput(e.target.value)}
                          placeholder="Ex: 345.987.123-00"
                        />
                      </div>
                    </div>

                    {/* Canhoto Digital / Imagem */}
                    <div className="space-y-1.5">
                      <Label className="text-xs">Canhoto Digitalizado / Foto do Documento</Label>
                      <div className="flex items-center gap-4 p-3 rounded-lg border border-border bg-muted/20">
                        <div className="h-16 w-24 rounded border overflow-hidden shrink-0 bg-muted">
                          <img
                            src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80"
                            alt="Canhoto"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="text-xs space-y-0.5">
                          <p className="font-semibold text-foreground">Canhoto Assinado Digitalmente</p>
                          <p className="text-[11px] text-muted-foreground">
                            Georreferenciado no ponto de entrega (-23.5614, -46.6559)
                          </p>
                          <Badge variant="outline" size="sm" className="text-[10px] border-emerald-500/40 text-emerald-500">
                            Pronto para SEFAZ
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <Button
                      onClick={handleTransmitProof}
                      disabled={isTransmittingProof}
                      className="w-full gap-2 bg-orange-600 hover:bg-orange-700 text-white font-semibold shadow-xs"
                    >
                      <Send className={cn('h-4 w-4', isTransmittingProof && 'animate-spin')} />
                      <span>{isTransmittingProof ? 'Transmitindo à SEFAZ via ACBr...' : 'Transmitir Comprovante de Entrega à SEFAZ'}</span>
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full min-h-[320px] rounded-xl border border-dashed border-border flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
                <FileCheck className="h-10 w-10 text-muted-foreground/50 mb-3" />
                <p className="font-semibold text-foreground text-sm">Selecione uma Entrega ao Lado</p>
                <p className="text-xs max-w-sm mt-1">
                  Escolha qualquer carga da lista para gerar e homologar o Comprovante de Entrega oficial da SEFAZ via ACBr API.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 3: MANIFESTO DE CARGAS (MDF-E & CT-E) */}
      {activeTab === 'mdfe_manifest' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Manifestos de Documentos Fiscais Eletrônicos (MDF-e)
              </h3>
              <p className="text-xs text-muted-foreground">
                Agrupamento obrigatório de Conhecimentos de Transporte (CT-e) e NF-e para transporte rodoviário.
              </p>
            </div>
            <Button size="sm" className="gap-1.5 bg-orange-600 hover:bg-orange-700 text-white text-xs">
              <Plus className="h-3.5 w-3.5" />
              <span>Novo MDF-e / Romaneio</span>
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {routes.map((route) => {
              const mdfeKey = `3526111234567800019958001000${route.id.replace(/\D/g, '').padEnd(6, '0')}1000000010`

              return (
                <div key={route.id} className="rounded-xl border border-border bg-card p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-sm text-foreground">{route.code}</span>
                    <Badge variant="outline" size="sm" className="border-orange-500/40 text-orange-400 font-mono text-[10px]">
                      MDF-e Homologado
                    </Badge>
                  </div>

                  <p className="text-xs font-semibold text-foreground">{route.title}</p>

                  <div className="space-y-1 text-xs text-muted-foreground">
                    <p>Veículo: <span className="font-semibold text-foreground font-mono">{route.vehiclePlate}</span> ({route.vehicleType})</p>
                    <p>Condutor: <span className="font-semibold text-foreground">{route.driverName}</span></p>
                    <p>Documentos Vinculados: <span className="font-bold text-foreground font-mono">{route.deliveryIds.length} NF-e / CT-e</span></p>
                    <p>Peso Total: <span className="font-bold text-foreground font-mono">{formatWeight(route.totalWeightKg)}</span></p>
                  </div>

                  <div className="p-2.5 rounded-lg border border-border/80 bg-muted/20 space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Chave de Acesso MDF-e</span>
                    <p className="font-mono text-[10px] text-muted-foreground truncate">{mdfeKey}</p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedRouteForDamdfe(route)
                        setIsDamdfeModalOpen(true)
                      }}
                      className="text-xs h-7 gap-1 border-orange-500/40 text-orange-400 hover:bg-orange-500/10 cursor-pointer"
                    >
                      <Eye className="h-3 w-3" />
                      <span>Ver DAMDFE</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedRouteForDamdfe(route)
                        setIsDamdfeModalOpen(true)
                      }}
                      className="text-xs h-7 gap-1 text-orange-500 hover:text-orange-400 cursor-pointer"
                    >
                      <Download className="h-3 w-3" />
                      <span>Baixar XML</span>
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ABA 4: VALIDADOR DE CHAVE DE ACESSO */}
      {activeTab === 'key_validator' && (
        <div className="max-w-2xl mx-auto space-y-5 rounded-xl border border-border bg-card p-6">
          <div>
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Barcode className="h-4 w-4 text-orange-500" />
              <span>Validador e Decompositor de Chave de Acesso (44 Dígitos)</span>
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Insira a chave numérica da NF-e para verificar a autenticidade do Dígito Verificador (Módulo 11) e extrair os metadados fiscais.
            </p>
          </div>

          <div className="flex gap-2">
            <Input
              value={keyToValidate}
              onChange={(e) => setKeyToValidate(e.target.value)}
              placeholder="Cole os 44 dígitos da chave de acesso"
              className="font-mono text-xs tracking-wider"
            />
            <Button
              onClick={handleValidateKey}
              className="bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs shrink-0"
            >
              Validar Chave
            </Button>
          </div>

          {validationResult && (
            <div className="space-y-4 pt-2">
              <div
                className={cn(
                  'p-3.5 rounded-xl border flex items-center gap-2.5 text-xs font-semibold',
                  validationResult.valid
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                )}
              >
                {validationResult.valid ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                ) : (
                  <AlertCircle className="h-5 w-5 shrink-0" />
                )}
                <span>{validationResult.message}</span>
              </div>

              {validationResult.details && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-muted/20 p-4 rounded-xl border border-border">
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">UF Emitente</span>
                    <p className="font-mono font-semibold text-foreground mt-0.5">{validationResult.details.uf} (São Paulo)</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Ano / Mês</span>
                    <p className="font-mono font-semibold text-foreground mt-0.5">{validationResult.details.anoMes}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">CNPJ Emitente</span>
                    <p className="font-mono font-semibold text-foreground mt-0.5">{validationResult.details.cnpjEmitente}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Modelo</span>
                    <p className="font-mono font-semibold text-foreground mt-0.5">{validationResult.details.modelo} (NF-e)</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Série / Número</span>
                    <p className="font-mono font-semibold text-foreground mt-0.5">
                      Série {validationResult.details.serie} • Nº {validationResult.details.numeroNota}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Dígito Verificador (DV)</span>
                    <p
                      className={cn(
                        'font-mono font-semibold mt-0.5',
                        validationResult.details.isDvValid ? 'text-emerald-500' : 'text-rose-500'
                      )}
                    >
                      {validationResult.details.dv}{' '}
                      {validationResult.details.isDvValid
                        ? '(Válido Módulo 11)'
                        : `(Incorreto: esperado ${validationResult.details.calculatedDv})`}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal de Visualização e Impressão do DAMDFE Oficial */}
      <DamdfeModal
        route={selectedRouteForDamdfe}
        deliveries={deliveries}
        isOpen={isDamdfeModalOpen}
        onClose={() => setIsDamdfeModalOpen(false)}
      />
    </div>
  )
}
