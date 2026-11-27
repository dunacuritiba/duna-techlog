import React, { useState, useEffect } from 'react'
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Sparkles,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Key,
  MessageSquare,
  RefreshCw,
  Cpu,
  Car,
  UserCheck,
  Wrench,
  Send,
  ExternalLink,
} from 'lucide-react'
import { Vehicle, Driver, GroqAuditReport, ComplianceAlert } from '@/types/logistics'
import {
  getGroqApiKey,
  setGroqApiKey,
  getGroqModel,
  setGroqModel,
  runFleetComplianceAudit,
  askGroqAssistant,
} from '@/services/groqService'

interface GroqComplianceModalProps {
  isOpen: boolean
  onClose: () => void
  vehicles: Vehicle[]
  drivers: Driver[]
  auditReport: GroqAuditReport | null
  onUpdateAuditReport: (report: GroqAuditReport) => void
}

export const GroqComplianceModal: React.FC<GroqComplianceModalProps> = ({
  isOpen,
  onClose,
  vehicles,
  drivers,
  auditReport,
  onUpdateAuditReport,
}) => {
  const [apiKeyInput, setApiKeyInput] = useState(getGroqApiKey())
  const [modelInput, setModelInput] = useState(getGroqModel())
  const [keySavedStatus, setKeySavedStatus] = useState(false)
  const [isLoadingAudit, setIsLoadingAudit] = useState(false)
  const [filterSeverity, setFilterSeverity] = useState<string>('todos')

  // Chat com Copiloto Groq
  const [chatQuestion, setChatQuestion] = useState('')
  const [chatMessages, setChatMessages] = useState<
    Array<{ sender: 'user' | 'ia'; text: string; time: string }>
  >([
    {
      sender: 'ia',
      text: 'Olá! Sou o Copiloto de IA do DUNA-techlog via Groq. Analiso as documentações da frota, vencimentos de CNH, exames toxicológicos e revisões mecânicas para evitar multas da ANTT e Detran. Como posso ajudar seu planejamento operacional hoje?',
      time: 'Agora',
    },
  ])
  const [isSendingMessage, setIsSendingMessage] = useState(false)

  const handleSaveApiKey = () => {
    setGroqApiKey(apiKeyInput)
    setGroqModel(modelInput)
    setKeySavedStatus(true)
    setTimeout(() => setKeySavedStatus(false), 2500)
    // Roda nova varredura com a nova chave
    handleRunAudit()
  }

  const handleRunAudit = async () => {
    setIsLoadingAudit(true)
    try {
      const report = await runFleetComplianceAudit(vehicles, drivers)
      onUpdateAuditReport(report)
    } finally {
      setIsLoadingAudit(false)
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatQuestion.trim() || isSendingMessage) return

    const userText = chatQuestion
    setChatQuestion('')
    const timeNow = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

    setChatMessages((prev) => [...prev, { sender: 'user', text: userText, time: timeNow }])
    setIsSendingMessage(true)

    try {
      const reply = await askGroqAssistant(userText, vehicles, drivers)
      setChatMessages((prev) => [...prev, { sender: 'ia', text: reply, time: timeNow }])
    } catch (err: any) {
      setChatMessages((prev) => [
        ...prev,
        { sender: 'ia', text: `Desculpe, ocorreu um erro ao consultar o Groq: ${err.message}`, time: timeNow },
      ])
    } finally {
      setIsSendingMessage(false)
    }
  }

  const filteredAlerts = (auditReport?.alerts || []).filter((a) => {
    if (filterSeverity === 'todos') return true
    return a.severity === filterSeverity
  })

  const hasApiKey = Boolean(getGroqApiKey())

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                <Cpu className="h-4 w-4" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold flex items-center gap-2">
                  Auditoria de Documentação & Risco IA
                  <Badge variant="purple" className="text-[10px] font-mono gap-1">
                    <Sparkles className="h-3 w-3" /> Groq IA
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Medição proativa de vencimento de CNHs, toxicológicos e documentação veicular (CRLV/ANTT).
                </DialogDescription>
              </div>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={handleRunAudit}
              disabled={isLoadingAudit}
              className="gap-1.5 h-8 text-xs shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingAudit ? 'animate-spin text-primary' : ''}`} />
              {isLoadingAudit ? 'Analisando...' : 'Reavaliar Frota'}
            </Button>
          </div>
        </DialogHeader>

        {/* Banner do Score Geral de Conformidade */}
        {auditReport && (
          <div className="p-4 rounded-xl border bg-gradient-to-r from-muted/50 via-card to-muted/20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Índice de Conformidade da Frota
                  </span>
                  <Badge
                    variant={
                      auditReport.overallRiskLevel === 'critico'
                        ? 'destructive'
                        : auditReport.overallRiskLevel === 'moderado'
                        ? 'warning'
                        : 'success'
                    }
                  >
                    Risco {auditReport.overallRiskLevel.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-xs text-foreground font-medium max-w-xl">
                  {auditReport.summary}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  Última varredura: {auditReport.timestamp} • Modelo: {auditReport.modelUsed}
                </p>
              </div>

              <div className="text-right sm:border-l sm:pl-6 shrink-0">
                <span className="text-xs text-muted-foreground block">Score Geral</span>
                <span
                  className={`text-3xl font-extrabold ${
                    auditReport.overallScore < 70
                      ? 'text-destructive'
                      : auditReport.overallScore < 85
                      ? 'text-amber-600'
                      : 'text-emerald-600'
                  }`}
                >
                  {auditReport.overallScore}/100
                </span>
              </div>
            </div>
          </div>
        )}

        <Tabs defaultValue="alertas" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="alertas" className="text-xs gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5" />
              Alertas Ativos ({auditReport?.alerts.length || 0})
            </TabsTrigger>
            <TabsTrigger value="copiloto" className="text-xs gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" />
              Copiloto de IA
            </TabsTrigger>
            <TabsTrigger value="config" className="text-xs gap-1.5">
              <Key className="h-3.5 w-3.5" />
              Conexão Groq
            </TabsTrigger>
          </TabsList>

          {/* ABA 1: ALERTAS DE COMPLIANCE & MEDIÇÕES */}
          <TabsContent value="alertas" className="space-y-3 pt-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span>Filtrar severidade:</span>
                <select
                  aria-label="Filtrar por severidade"
                  value={filterSeverity}
                  onChange={(e) => setFilterSeverity(e.target.value)}
                  className="h-8 rounded-md border border-input bg-background px-2.5 text-xs"
                >
                  <option value="todos">Todos ({auditReport?.alerts.length || 0})</option>
                  <option value="critico">Críticos</option>
                  <option value="alto">Altos</option>
                  <option value="medio">Médios</option>
                </select>
              </div>

              {!hasApiKey && (
                <div className="text-[11px] text-amber-700 dark:text-amber-300 font-medium flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  <span>Modo local ativo. Configure a API Groq na aba Conexão.</span>
                </div>
              )}
            </div>

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {filteredAlerts.map((alert) => {
                const isCritical = alert.severity === 'critico'
                const isHigh = alert.severity === 'alto'

                return (
                  <div
                    key={alert.id}
                    className={`p-3.5 rounded-xl border transition-all text-xs space-y-2 ${
                      isCritical
                        ? 'border-destructive/40 bg-destructive/5'
                        : isHigh
                        ? 'border-amber-300/60 bg-amber-50/30 dark:bg-amber-950/20 dark:border-amber-900/50'
                        : 'border-border bg-card'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        {alert.category === 'cnh' ? (
                          <UserCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        ) : alert.category === 'toxicologico' ? (
                          <Calendar className="h-4 w-4 text-purple-600 shrink-0 mt-0.5" />
                        ) : alert.category === 'veiculo_documento' ? (
                          <Car className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                        ) : (
                          <Wrench className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-foreground">{alert.title}</span>
                            <Badge
                              variant={
                                alert.severity === 'critico'
                                  ? 'destructive'
                                  : alert.severity === 'alto'
                                  ? 'warning'
                                  : 'secondary'
                              }
                              className="text-[10px] uppercase font-bold"
                            >
                              {alert.severity}
                            </Badge>
                          </div>
                          <p className="text-muted-foreground mt-0.5 font-medium">
                            Alvo: <strong className="text-foreground">{alert.targetName}</strong>
                          </p>
                        </div>
                      </div>

                      {alert.daysUntilExpiry !== undefined && (
                        <span
                          className={`font-mono text-xs font-bold px-2 py-0.5 rounded shrink-0 ${
                            alert.daysUntilExpiry < 0
                              ? 'bg-destructive text-destructive-foreground'
                              : alert.daysUntilExpiry <= 30
                              ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                              : 'bg-muted text-foreground'
                          }`}
                        >
                          {alert.daysUntilExpiry < 0
                            ? `Vencido há ${Math.abs(alert.daysUntilExpiry)}d`
                            : `Vence em ${alert.daysUntilExpiry}d`}
                        </span>
                      )}
                    </div>

                    <p className="text-muted-foreground">{alert.description}</p>

                    <div className="p-2 rounded bg-background/80 border text-[11px] flex items-start gap-1.5">
                      <strong className="text-primary shrink-0">Ação Recomendada pela IA:</strong>
                      <span className="text-foreground">{alert.actionRecommended}</span>
                    </div>
                  </div>
                )
              })}

              {filteredAlerts.length === 0 && (
                <div className="py-12 text-center text-xs text-muted-foreground border rounded-xl border-dashed">
                  Nenhum alerta com a severidade selecionada.
                </div>
              )}
            </div>
          </TabsContent>

          {/* ABA 2: COPILOTO INTERATIVO GROQ */}
          <TabsContent value="copiloto" className="space-y-3 pt-3">
            <div className="border rounded-xl p-3 h-[320px] overflow-y-auto space-y-3 bg-muted/20">
              {chatMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl p-3 text-xs shadow-sm leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-card border text-card-foreground'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-[10px] mb-1 opacity-80">
                      {msg.sender === 'user' ? 'Você (Gestor)' : 'Copiloto DUNA-techlog (Groq)'}
                    </div>
                    <div className="space-y-1 whitespace-pre-wrap">
                      {msg.text.split('\n').map((line, lineIdx) => {
                        // Renderiza negrito **texto**
                        const parts = line.split(/(\*\*.*?\*\*)/g)
                        return (
                          <p key={lineIdx} className={line.startsWith('- ') ? 'pl-2' : ''}>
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
                <div className="flex items-center gap-2 text-xs text-muted-foreground italic p-2">
                  <Sparkles className="h-3.5 w-3.5 animate-spin text-orange-500" />
                  Groq analisando frotas e motoristas...
                </div>
              )}
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <Input
                placeholder="Ex: Qual caminhão está com revisão atrasada? O motorista Antônio pode viajar?"
                value={chatQuestion}
                onChange={(e) => setChatQuestion(e.target.value)}
                disabled={isSendingMessage}
                className="text-xs"
              />
              <Button type="submit" size="sm" disabled={isSendingMessage || !chatQuestion.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </TabsContent>

          {/* ABA 3: CONFIGURAÇÃO DA CHAVE GROQ */}
          <TabsContent value="config" className="space-y-4 pt-3">
            <div className="p-4 rounded-xl border bg-card space-y-4 text-xs">
              <div>
                <h4 className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                  <Key className="h-4 w-4 text-primary" />
                  Chave de API do Groq (Inference Engine)
                </h4>
                <p className="text-muted-foreground mt-1">
                  O Groq fornece inferência Llama com latência ultrabaixa para análise de risco, triagem de multas e auditoria de frotas em milissegundos.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="groqApiKey" className="text-xs">
                  Groq API Key (gsk_...)
                </Label>
                <Input
                  id="groqApiKey"
                  type="password"
                  placeholder="gsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                />
                <p className="text-[11px] text-muted-foreground">
                  Sua chave é armazenada com segurança no seu navegador via `localStorage`. Se não tiver uma, obtenha gratuitamente no console do{' '}
                  <a
                    href="https://console.groq.com/keys"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline inline-flex items-center gap-0.5"
                  >
                    Groq Console <ExternalLink className="h-3 w-3" />
                  </a>.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="groqModel" className="text-xs">
                  Modelo de IA
                </Label>
                <select
                  id="groqModel"
                  value={modelInput}
                  onChange={(e) => setModelInput(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs"
                >
                  <option value="openai/gpt-oss-120b">
                    openai/gpt-oss-120b (Recomendado - 120B Parâmetros, Alta Capacidade & Precisão)
                  </option>
                  <option value="openai/gpt-oss-20b">
                    openai/gpt-oss-20b (Respostas Instantâneas em Poucos Milissegundos)
                  </option>
                  <option value="qwen/qwen3.8-27b">
                    qwen/qwen3.8-27b (Excelente Raciocínio Operacional)
                  </option>
                </select>
              </div>

              <div className="flex items-center justify-between pt-2 border-t">
                {keySavedStatus && (
                  <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4" /> Configuração salva com sucesso!
                  </span>
                )}
                {!keySavedStatus && <span />}

                <Button size="sm" onClick={handleSaveApiKey} className="gap-1.5 shadow">
                  <CheckCircle2 className="h-4 w-4" />
                  Salvar e Conectar Groq
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="pt-2 border-t">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
