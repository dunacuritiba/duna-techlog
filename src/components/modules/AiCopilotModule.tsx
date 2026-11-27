import React, { useState, useRef, useEffect } from 'react'
import {
  Sparkles,
  Send,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Key,
  RefreshCw,
  Cpu,
  Car,
  UserCheck,
  Wrench,
  DollarSign,
  PackageCheck,
  Route,
  Boxes,
  HelpCircle,
  ExternalLink,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Vehicle,
  Driver,
  Delivery,
  RouteDispatch,
  InventoryItem,
  GroqAuditReport,
  ComplianceAlert,
} from '@/types/logistics'
import {
  getGroqApiKey,
  setGroqApiKey,
  getGroqModel,
  setGroqModel,
  runFleetComplianceAudit,
  askGroqAssistant,
} from '@/services/groqService'
import { formatCurrency, formatWeight } from '@/lib/utils'

interface AiCopilotModuleProps {
  vehicles: Vehicle[]
  drivers: Driver[]
  deliveries: Delivery[]
  routes: RouteDispatch[]
  inventory: InventoryItem[]
  auditReport: GroqAuditReport | null
  onUpdateAuditReport: (report: GroqAuditReport) => void
}

interface ChatMessage {
  id: string
  sender: 'user' | 'ia'
  text: string
  time: string
}

export const AiCopilotModule: React.FC<AiCopilotModuleProps> = ({
  vehicles,
  drivers,
  deliveries,
  routes,
  inventory,
  auditReport,
  onUpdateAuditReport,
}) => {
  const [apiKeyInput, setApiKeyInput] = useState(getGroqApiKey())
  const [modelInput, setModelInput] = useState(getGroqModel())
  const [showConfig, setShowConfig] = useState(false)
  const [keySavedStatus, setKeySavedStatus] = useState(false)
  const [isLoadingAudit, setIsLoadingAudit] = useState(false)
  const [filterCategory, setFilterCategory] = useState<string>('todos')

  // Chat com Copiloto
  const [chatQuestion, setChatQuestion] = useState('')
  const [isSendingMessage, setIsSendingMessage] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'ia',
      text: 'Olá! Sou o seu **Copiloto Operacional DUNA-techlog com IA Groq**. Tenho visão total em tempo real da sua transportadora: **frotas, motoristas, romaneios, cargas/entregas, ocorrências, armazém e financeiro de fretes**.\n\nComo posso ajudar sua tomada de decisão operacional agora?',
      time: 'Agora',
    },
  ])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [chatMessages])

  // Métricas rápidas da operação
  const totalFreightRevenue = deliveries.reduce((acc, d) => acc + d.freightValue, 0)
  const inTransitCount = deliveries.filter((d) => d.status === 'em_transito').length
  const occurrenceCount = deliveries.filter((d) => d.status === 'ocorrencia').length
  const deliveredCount = deliveries.filter((d) => d.status === 'entregue').length

  const handleRunAudit = async () => {
    setIsLoadingAudit(true)
    try {
      const report = await runFleetComplianceAudit(vehicles, drivers)
      onUpdateAuditReport(report)
    } finally {
      setIsLoadingAudit(false)
    }
  }

  const handleSaveApiKey = () => {
    setGroqApiKey(apiKeyInput)
    setGroqModel(modelInput)
    setKeySavedStatus(true)
    setTimeout(() => {
      setKeySavedStatus(false)
      setShowConfig(false)
    }, 2000)
    handleRunAudit()
  }

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || chatQuestion
    if (!text.trim() || isSendingMessage) return

    setChatQuestion('')
    const timeNow = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    const userMsgId = `user-${Date.now()}`

    setChatMessages((prev) => [
      ...prev,
      { id: userMsgId, sender: 'user', text, time: timeNow },
    ])
    setIsSendingMessage(true)

    try {
      const context = { vehicles, drivers, deliveries, routes, inventory }
      const reply = await askGroqAssistant(text, context)
      const iaMsgId = `ia-${Date.now()}`
      setChatMessages((prev) => [
        ...prev,
        { id: iaMsgId, sender: 'ia', text: reply, time: timeNow },
      ])
    } catch (err: any) {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'ia',
          text: `Desculpe, ocorreu um erro ao consultar o Groq: ${err.message}`,
          time: timeNow,
        },
      ])
    } finally {
      setIsSendingMessage(false)
    }
  }

  const quickPrompts = [
    'Qual motorista precisa renovar a CNH com urgência?',
    'Qual é o faturamento total dos fretes e cargas de hoje?',
    'Tem algum caminhão com sobrepeso ou manutenção vencida?',
    'Quais entregas tiveram ocorrência e precisam de reentrega?',
    'Qual é o status das cargas no armazém e Cross-Docking?',
  ]

  const filteredAlerts = (auditReport?.alerts || []).filter((a) => {
    if (filterCategory === 'todos') return true
    if (filterCategory === 'cnh_tox') return a.category === 'cnh' || a.category === 'toxicologico'
    if (filterCategory === 'veiculo') return a.category === 'veiculo_documento' || a.category === 'antt'
    if (filterCategory === 'manutencao') return a.category === 'manutencao'
    return true
  })

  return (
    <div className="space-y-6">
      {/* Top Banner da Feature */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-2xl border bg-gradient-to-r from-orange-50/60 via-card to-purple-50/40 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> Inteligência Operacional
            </span>
            <Badge variant="purple" className="text-[10px] font-mono gap-1">
              Groq {getGroqModel().split('/')[1] || getGroqModel()}
            </Badge>
            <Badge variant="success" className="text-[10px]">
              Motor Ativo
            </Badge>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Copiloto IA & Centro de Auditoria 360°
          </h2>
          <p className="text-xs text-muted-foreground max-w-2xl">
            Tire dúvidas em tempo real sobre frotas, motoristas, romaneios, fretes faturados e conformidade legal (Detran, ANTT e Contran).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRunAudit}
            disabled={isLoadingAudit}
            className="gap-1.5 text-xs h-9 bg-card"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoadingAudit ? 'animate-spin text-primary' : ''}`} />
            {isLoadingAudit ? 'Reavaliando...' : 'Reavaliar Auditoria'}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowConfig(!showConfig)}
            className="gap-1.5 text-xs h-9"
          >
            <Key className="h-3.5 w-3.5" />
            Configuração Groq
          </Button>
        </div>
      </div>

      {/* Painel Retrátil de Configurações da Chave Groq */}
      {showConfig && (
        <Card className="p-4 border-orange-200 bg-orange-50/20 dark:bg-orange-950/20 text-xs space-y-3">
          <div className="flex justify-between items-center">
            <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Key className="h-4 w-4 text-orange-600" />
              Configurações de Conexão com o Groq
            </h4>
            <Button variant="ghost" size="sm" onClick={() => setShowConfig(false)} className="h-7 text-xs">
              Fechar
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="apiKeyMod" className="text-xs">Chave Groq API Key</Label>
              <Input
                id="apiKeyMod"
                type="password"
                placeholder="gsk_..."
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="modelMod" className="text-xs">Modelo de Inferência</Label>
              <select
                id="modelMod"
                value={modelInput}
                onChange={(e) => setModelInput(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs"
              >
                <option value="openai/gpt-oss-120b">openai/gpt-oss-120b (Recomendado - 120B Parâmetros)</option>
                <option value="openai/gpt-oss-20b">openai/gpt-oss-20b (Instantâneo)</option>
                <option value="qwen/qwen3.8-27b">qwen/qwen3.8-27b</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1 border-t">
            {keySavedStatus && (
              <span className="text-xs text-emerald-600 font-semibold self-center">
                Salvo com sucesso!
              </span>
            )}
            <Button size="sm" onClick={handleSaveApiKey} className="h-8 text-xs">
              Salvar Alterações
            </Button>
          </div>
        </Card>
      )}

      {/* Grid Principal: Auditoria & Medições (Esquerda) vs. Chat Ativo Copiloto (Direita) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLUNA ESQUERDA: AUDITORIA, MEDIÇÕES & MÉTRICAS (5 colunas) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Card 1: Score de Risco da Frota */}
          {auditReport && (
            <Card className="p-4 border-l-4 border-l-orange-500 bg-card shadow-xs">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                    Conformidade Operacional
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-2xl font-black text-foreground">
                      {auditReport.overallScore}/100
                    </span>
                    <Badge
                      variant={
                        auditReport.overallRiskLevel === 'critico'
                          ? 'destructive'
                          : auditReport.overallRiskLevel === 'moderado'
                          ? 'warning'
                          : 'success'
                      }
                      className="uppercase font-bold text-[10px]"
                    >
                      Risco {auditReport.overallRiskLevel}
                    </Badge>
                  </div>
                </div>

                <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                  <ShieldAlert className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                </div>
              </div>

              <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                {auditReport.summary}
              </p>
            </Card>
          )}

          {/* Card 2: 4 Métricas Rápidas Operacionais */}
          <div className="grid grid-cols-2 gap-3">
            <Card className="p-3">
              <div className="flex items-center justify-between text-muted-foreground text-xs">
                <span>Receita Fretes</span>
                <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
              </div>
              <p className="text-base font-bold text-foreground mt-1">
                {formatCurrency(totalFreightRevenue)}
              </p>
              <span className="text-[10px] text-muted-foreground">{deliveries.length} entregas ativas</span>
            </Card>

            <Card className="p-3">
              <div className="flex items-center justify-between text-muted-foreground text-xs">
                <span>Em Trânsito</span>
                <PackageCheck className="h-3.5 w-3.5 text-blue-600" />
              </div>
              <p className="text-base font-bold text-foreground mt-1">{inTransitCount}</p>
              <span className="text-[10px] text-muted-foreground">
                {occurrenceCount > 0 ? `${occurrenceCount} ocorrência` : 'Sem ocorrências'}
              </span>
            </Card>

            <Card className="p-3">
              <div className="flex items-center justify-between text-muted-foreground text-xs">
                <span>Romaneios</span>
                <Route className="h-3.5 w-3.5 text-purple-600" />
              </div>
              <p className="text-base font-bold text-foreground mt-1">{routes.length} rotas</p>
              <span className="text-[10px] text-muted-foreground">
                {vehicles.filter((v) => v.status === 'em_rota').length} veículos em rota
              </span>
            </Card>

            <Card className="p-3">
              <div className="flex items-center justify-between text-muted-foreground text-xs">
                <span>Armazém / WMS</span>
                <Boxes className="h-3.5 w-3.5 text-amber-600" />
              </div>
              <p className="text-base font-bold text-foreground mt-1">{inventory.length} SKUs</p>
              <span className="text-[10px] text-muted-foreground">Docas de Cross-Docking ativas</span>
            </Card>
          </div>

          {/* Card 3: Lista de Alertas de Vencimentos & Medições */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold">Vencimentos & Alertas Regulatórios</CardTitle>
                <CardDescription className="text-xs">
                  CNHs, Toxicológicos, CRLV, ANTT e Revisões mecânicas
                </CardDescription>
              </div>
              <Badge variant="outline" className="text-xs">
                {filteredAlerts.length}
              </Badge>
            </div>

            {/* Filtros de Categoria */}
            <div className="flex flex-wrap gap-1 border-b pb-2 text-xs">
              <button
                onClick={() => setFilterCategory('todos')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  filterCategory === 'todos' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                Todos ({auditReport?.alerts.length || 0})
              </button>
              <button
                onClick={() => setFilterCategory('cnh_tox')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  filterCategory === 'cnh_tox' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                CNH & Tóxico
              </button>
              <button
                onClick={() => setFilterCategory('veiculo')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  filterCategory === 'veiculo' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                CRLV & ANTT
              </button>
              <button
                onClick={() => setFilterCategory('manutencao')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  filterCategory === 'manutencao' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                Revisão
              </button>
            </div>

            {/* Lista Rolável de Alertas */}
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {filteredAlerts.map((alert) => {
                const isCritical = alert.severity === 'critico'
                const isHigh = alert.severity === 'alto'

                return (
                  <div
                    key={alert.id}
                    className={`p-3 rounded-lg border text-xs space-y-1.5 transition-all ${
                      isCritical
                        ? 'border-destructive/40 bg-destructive/5'
                        : isHigh
                        ? 'border-amber-300/60 bg-amber-50/30 dark:bg-amber-950/20'
                        : 'border-border bg-card'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {alert.category === 'cnh' ? (
                          <UserCheck className="h-3.5 w-3.5 text-primary shrink-0" />
                        ) : alert.category === 'toxicologico' ? (
                          <Calendar className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                        ) : alert.category === 'veiculo_documento' ? (
                          <Car className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                        ) : (
                          <Wrench className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        )}
                        <span className="font-bold text-foreground truncate max-w-[180px]">
                          {alert.title}
                        </span>
                      </div>

                      <Badge
                        variant={isCritical ? 'destructive' : isHigh ? 'warning' : 'secondary'}
                        className="text-[9px] uppercase font-bold shrink-0"
                      >
                        {alert.severity}
                      </Badge>
                    </div>

                    <p className="text-[11px] text-muted-foreground">
                      <strong>{alert.targetName}</strong>: {alert.description}
                    </p>

                    <div className="pt-1 text-[10px] text-primary font-medium">
                      👉 <strong>Ação:</strong> {alert.actionRecommended}
                    </div>
                  </div>
                )
              })}

              {filteredAlerts.length === 0 && (
                <div className="py-8 text-center text-xs text-muted-foreground border rounded-lg border-dashed">
                  Nenhum alerta nesta categoria.
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* COLUNA DIREITA: CHAT ATIVO COM O COPILOTO GROQ (7 colunas) */}
        <div className="lg:col-span-7 flex flex-col h-[740px] rounded-2xl border bg-card shadow-sm overflow-hidden">
          {/* Header do Chat */}
          <div className="p-4 border-b bg-muted/30 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center font-bold">
                <Cpu className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-foreground flex items-center gap-1.5">
                  Copiloto Operacional TMS & WMS
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Alimentado por Groq • Respostas com dados reais da sua transportadora
                </p>
              </div>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                setChatMessages([
                  {
                    id: 'reset',
                    sender: 'ia',
                    text: 'Conversa reiniciada. Como posso ajudar com sua operação, frotas ou financeiro agora?',
                    time: 'Agora',
                  },
                ])
              }
              className="text-xs text-muted-foreground h-8"
            >
              Limpar Conversa
            </Button>
          </div>

          {/* Sugestões de Perguntas Rápidas (Pills) */}
          <div className="p-3 border-b bg-muted/10 overflow-x-auto flex gap-2 shrink-0">
            {quickPrompts.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(prompt)}
                disabled={isSendingMessage}
                className="text-[11px] px-2.5 py-1 rounded-full border bg-background hover:bg-muted text-foreground transition-all shrink-0 cursor-pointer text-left whitespace-nowrap shadow-2xs hover:border-primary/50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Histórico Rolável de Mensagens */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl p-3.5 text-xs shadow-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-primary text-primary-foreground rounded-br-xs'
                      : 'bg-muted/40 border text-card-foreground rounded-bl-xs'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-[10px] mb-1.5 opacity-80">
                    {msg.sender === 'user' ? 'Você (Gestor de Tráfego)' : 'Copiloto DUNA-techlog (Groq)'}
                  </div>

                  <div className="space-y-1.5 whitespace-pre-wrap">
                    {msg.text.split('\n').map((line, lineIdx) => {
                      const trimmed = line.trim()
                      // Se for título Markdown (ex: ### Título)
                      if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
                        const headingText = trimmed.replace(/^#{2,3}\s+/, '')
                        return (
                          <h4 key={lineIdx} className="font-bold text-foreground text-xs pt-2 pb-0.5 border-b border-border/40">
                            {headingText}
                          </h4>
                        )
                      }
                      // Se for linha de tabela Markdown (ex: | Item | Valor |)
                      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
                        if (trimmed.includes('---')) return null // Ignora linha de separação da tabela
                        const cells = trimmed.split('|').filter(c => c.trim().length > 0)
                        return (
                          <div key={lineIdx} className="grid grid-cols-2 sm:grid-cols-3 gap-2 py-1 px-2 rounded bg-background/50 border text-[11px] font-mono">
                            {cells.map((cell, cIdx) => (
                              <span key={cIdx} className={cIdx === 0 ? 'font-semibold text-foreground' : 'text-muted-foreground'}>
                                {cell.trim()}
                              </span>
                            ))}
                          </div>
                        )
                      }

                      // Linhas normais com negrito e marcadores
                      const parts = line.split(/(\*\*.*?\*\*)/g)
                      return (
                        <p key={lineIdx} className={line.startsWith('- ') ? 'pl-2 text-foreground' : ''}>
                          {parts.map((part, partIdx) => {
                            if (part.startsWith('**') && part.endsWith('**')) {
                              return (
                                <strong key={partIdx} className="font-semibold text-foreground">
                                  {part.slice(2, -2)}
                                </strong>
                              )
                            }
                            return part
                          })}
                        </p>
                      )
                    })}
                  </div>
                </div>

                <span className="text-[10px] text-muted-foreground mt-1 px-1">
                  {msg.time}
                </span>
              </div>
            ))}

            {isSendingMessage && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground italic p-3 rounded-xl bg-muted/20 border border-dashed w-fit">
                <Sparkles className="h-4 w-4 animate-spin text-orange-500" />
                <span>Groq analisando frotas, romaneios, cargas e financeiro...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Campo de Envio de Mensagens */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSendMessage()
            }}
            className="p-3 border-t bg-card flex gap-2 items-center"
          >
            <Input
              placeholder="Pergunte sobre frotas, motoristas, romaneios, custos, cargas..."
              value={chatQuestion}
              onChange={(e) => setChatQuestion(e.target.value)}
              disabled={isSendingMessage}
              className="text-xs h-10"
            />
            <Button
              type="submit"
              size="sm"
              disabled={isSendingMessage || !chatQuestion.trim()}
              className="h-10 px-4 gap-1.5 shrink-0"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Enviar</span>
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
