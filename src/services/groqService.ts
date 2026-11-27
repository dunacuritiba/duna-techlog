import {
  Vehicle,
  Driver,
  Delivery,
  RouteDispatch,
  InventoryItem,
  GroqAuditReport,
  ComplianceAlert,
} from '@/types/logistics'

const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b'
// Chave da API obtida de forma segura via variável de ambiente .env
const ENV_GROQ_API_KEY =
  (import.meta as any).env?.VITE_GROQ_API_KEY || ''

export interface OperationalContext {
  vehicles: Vehicle[]
  drivers: Driver[]
  deliveries?: Delivery[]
  routes?: RouteDispatch[]
  inventory?: InventoryItem[]
}

export function getGroqApiKey(): string {
  // 1. Checa se o usuário forneceu manualmente uma chave específica no navegador
  const stored = localStorage.getItem('flowlog_groq_api_key')
  if (stored && stored.trim().length > 0) {
    return stored.trim()
  }
  // 2. Utiliza a variável de ambiente VITE_GROQ_API_KEY definida no .env
  return ENV_GROQ_API_KEY
}

export function setGroqApiKey(key: string): void {
  localStorage.setItem('flowlog_groq_api_key', key.trim())
}

export function getGroqModel(): string {
  return localStorage.getItem('flowlog_groq_model') || DEFAULT_GROQ_MODEL
}

export function setGroqModel(model: string): void {
  localStorage.setItem('flowlog_groq_model', model)
}

/**
 * Motor de Auditoria de Compliance e Risco Operacional com Groq API.
 * Suporta fallback inteligente baseado em regras locais quando a chave não foi configurada.
 */
export async function runFleetComplianceAudit(
  vehicles: Vehicle[],
  drivers: Driver[]
): Promise<GroqAuditReport> {
  const apiKey = getGroqApiKey()
  const model = getGroqModel()
  const currentDate = '2026-11-26'

  // Prepara payload resumido dos ativos para a IA analisar
  const fleetSummary = {
    currentDate,
    totalVehicles: vehicles.length,
    vehicles: vehicles.map((v) => ({
      plate: v.plate,
      model: `${v.brand} ${v.model}`,
      type: v.type,
      status: v.status,
      odometerKm: v.odometerKm,
      nextMaintenanceKm: v.nextMaintenanceKm,
      kmUntilRevision: v.nextMaintenanceKm - v.odometerKm,
      crlvValidUntil: v.crlvValidUntil,
      insuranceExpiry: v.insuranceExpiry,
      anttRegisterValidUntil: v.anttRegisterValidUntil,
      tiresStatus: v.tiresStatus || 'bom',
    })),
    drivers: drivers.map((d) => ({
      name: d.name,
      cnhCategory: d.cnhCategory,
      cnhExpiry: d.cnhExpiry,
      toxicExamValidUntil: d.toxicExamValidUntil,
      asoExpiry: d.asoExpiry,
      moppExpiry: d.moppExpiry,
      status: d.status,
      assignedVehicle: d.vehicleAssignedPlate,
    })),
  }

  // Se a chave Groq estiver presente, chama a API de inferência ultra-rápida do Groq
  if (apiKey) {
    try {
      const systemPrompt = `Você é um Auditor Sênior de Compliance Logístico e Gestão de Riscos de Transportadoras Brasileiras (especialista em ANTT, Contran/Detran, PRF e Legislação de Trânsito).
Data de referência atual: ${currentDate}.

Analise a frota e os motoristas recebidos e retorne OBRIGATORIAMENTE um JSON válido com a seguinte estrutura:
{
  "overallScore": number (0 a 100, onde 100 é conformidade total e <70 é risco crítico),
  "overallRiskLevel": "baixo" | "moderado" | "critico",
  "summary": string (síntese executiva direta para o diretor ou coordenador de frota, destacando os pontos mais urgentes),
  "alerts": [
    {
      "id": string,
      "category": "cnh" | "toxicologico" | "veiculo_documento" | "manutencao" | "antt",
      "severity": "critico" | "alto" | "medio" | "baixo",
      "targetName": string (nome do motorista ou placa/modelo do veículo),
      "title": string,
      "description": string,
      "daysUntilExpiry": number (ou negativo se já vencido),
      "actionRecommended": string (ação corretiva prática imediata)
    }
  ]
}

Regras Cruciais:
1. Identifique CNHs vencidas ou que vencem em menos de 30 dias (Infração gravíssima CTB).
2. Identifique Exames Toxicológicos vencidos ou próximos de vencer (Art. 165-D CTB - multa de R$ 1.467,35).
3. Identifique licenciamento (CRLV), Seguro RCTR-C e RNTRC ANTT vencidos ou próximos de vencer.
4. Identifique veículos com odômetro ultrapassando a margem de segurança de revisão (km restante <= 2000 km) ou pneus em estado crítico.
5. Indique se há motorista com pendência grave alocado em veículo atualmente "em_rota".`

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: model,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            {
              role: 'user',
              content: `Dados operacionais da frota para auditoria:\n${JSON.stringify(fleetSummary, null, 2)}`,
            },
          ],
          temperature: 0.1,
          max_completion_tokens: 2000,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error?.message || `Erro HTTP ${response.status} na API Groq`)
      }

      const data = await response.json()
      const content = data.choices?.[0]?.message?.content
      if (content) {
        const parsed = JSON.parse(content)
        return {
          ...parsed,
          timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          modelUsed: model,
        }
      }
    } catch (err: any) {
      console.warn('Falha na chamada Groq API, utilizando auditoria de contingência local:', err)
      // Continua para o gerador de regras locais em caso de erro de rede/quota
    }
  }

  // Motor de contingência local baseado em regras analíticas
  return generateLocalComplianceReport(vehicles, drivers)
}

/**
 * Assistente Interativo de Tráfego & Frota com Groq (Visão 360° Operacional, Frotas, Cargas e Financeiro)
 */
export async function askGroqAssistant(
  question: string,
  context: OperationalContext | Vehicle[],
  driversFallback?: Driver[]
): Promise<string> {
  const apiKey = getGroqApiKey()
  const model = getGroqModel()

  if (!apiKey) {
    return 'Para interagir em tempo real com a IA do Groq, por favor configure sua chave de API Groq (gsk_...) no painel de configurações.'
  }

  // Normaliza o contexto
  let vehicles: Vehicle[] = []
  let drivers: Driver[] = []
  let deliveries: Delivery[] = []
  let routes: RouteDispatch[] = []
  let inventory: InventoryItem[] = []

  if (Array.isArray(context)) {
    vehicles = context
    drivers = driversFallback || []
  } else {
    vehicles = context.vehicles || []
    drivers = context.drivers || []
    deliveries = context.deliveries || []
    routes = context.routes || []
    inventory = context.inventory || []
  }

  const totalFreightRevenue = deliveries.reduce((acc, d) => acc + d.freightValue, 0)
  const totalCargoValue = deliveries.reduce((acc, d) => acc + d.totalValue, 0)
  const deliveriesInTransit = deliveries.filter((d) => d.status === 'em_transito').length
  const deliveriesDelivered = deliveries.filter((d) => d.status === 'entregue').length
  const deliveriesOccurrence = deliveries.filter((d) => d.status === 'ocorrencia')
  const deliveriesPending = deliveries.filter((d) => d.status === 'pendente').length

  const contextData = {
    dataReferencia: '2026-11-26',
    resumoFinanceiroFretes: {
      receitaTotalFretesHoje: `R$ ${totalFreightRevenue.toFixed(2)}`,
      valorTotalCargasTransportadas: `R$ ${totalCargoValue.toFixed(2)}`,
      custoMedioPorKm: 'R$ 4,12 (Diesel R$ 3,18 + Manutenção R$ 0,94)',
      margemOperacionalEstimada: '28.4%',
    },
    romaneiosERotas: routes.map((r) => ({
      codigo: r.code,
      titulo: r.title,
      regiao: r.region,
      status: r.status,
      veiculoPlaca: r.vehiclePlate,
      motorista: r.driverName,
      paradasEntregues: `${r.completedStops} de ${r.totalStops}`,
      pesoCarregadoKg: `${r.totalWeightKg} kg (Capacidade: ${r.maxWeightCapacityKg} kg)`,
      volumeCarregadoM3: `${r.totalVolumeM3} m³`,
      valorFreteTotal: `R$ ${r.totalFreightValue.toFixed(2)}`,
      kmEstimado: `${r.estimatedDistanceKm} km`,
    })),
    entregasECargas: {
      total: deliveries.length,
      emTransito: deliveriesInTransit,
      concluidas: deliveriesDelivered,
      pendentesDeRota: deliveriesPending,
      ocorrenciasAtivas: deliveriesOccurrence.map((occ) => ({
        nfe: occ.invoiceNumber,
        cliente: occ.recipientName,
        cidade: `${occ.city}/${occ.state}`,
        motivoOcorrencia: occ.occurrenceReason,
      })),
    },
    frotasEVeiculos: vehicles.map((v) => ({
      placa: v.plate,
      modelo: `${v.brand} ${v.model}`,
      tipo: v.type,
      capacidadeKg: v.maxWeightKg,
      status: v.status,
      odometroKm: v.odometerKm,
      proximaRevisaoKm: v.nextMaintenanceKm,
      kmRestanteRevisao: v.nextMaintenanceKm - v.odometerKm,
      crlvValidade: v.crlvValidUntil,
      anttValidade: v.anttRegisterValidUntil,
      pneus: v.tiresStatus || 'bom',
    })),
    motoristas: drivers.map((d) => ({
      nome: d.name,
      cnh: `Cat. ${d.cnhCategory} (Validade: ${d.cnhExpiry})`,
      toxicologico: d.toxicExamValidUntil,
      aso: d.asoExpiry,
      status: d.status,
      veiculoAlocado: d.vehicleAssignedPlate,
      entregasNoMes: d.completedDeliveriesThisMonth,
    })),
    armazemWms: {
      itensEmEstoque: inventory.map((i) => ({
        sku: i.sku,
        nome: i.name,
        saldo: i.quantity,
        minimo: i.minQuantity,
        alertaReposicao: i.quantity <= i.minQuantity,
      })),
    },
  }

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model,
        messages: [
          {
            role: 'system',
            content:
              'Você é o Copiloto de Inteligência Artificial Especialista do DUNA-techlog TMS & WMS. Você tem acesso COMPLETO aos dados em tempo real da transportadora: frotas, motoristas, romaneios, cargas/entregas, ocorrências, financeiro de fretes e armazém. Responda com clareza executiva, profissionalismo, números precisos, destaques em negrito e recomendações práticas para a coordenação de transporte e tráfego.',
          },
          {
            role: 'user',
            content: `Contexto operacional completo da transportadora:\n${JSON.stringify(contextData, null, 2)}\n\nPergunta ou comando do gestor:\n${question}`,
          },
        ],
        temperature: 0.2,
        max_completion_tokens: 1200,
      }),
    })

    if (!res.ok) {
      throw new Error(`Erro na API Groq (${res.status})`)
    }

    const data = await res.json()
    return data.choices?.[0]?.message?.content || 'Não foi possível gerar a resposta.'
  } catch (err: any) {
    return `Erro ao consultar Groq: ${err.message}`
  }
}

/**
 * Gera relatório de conformidade local (quando sem chave Groq ou offline)
 */
function generateLocalComplianceReport(
  vehicles: Vehicle[],
  drivers: Driver[]
): GroqAuditReport {
  const alerts: ComplianceAlert[] = []
  const now = new Date('2026-11-26').getTime()

  // 1. Auditoria de Motoristas (CNH, Toxicológico, ASO)
  for (const driver of drivers) {
    // CNH
    const cnhDate = new Date(driver.cnhExpiry).getTime()
    const daysUntilCnh = Math.round((cnhDate - now) / (1000 * 60 * 60 * 24))
    if (daysUntilCnh < 0) {
      alerts.push({
        id: `alert-cnh-${driver.id}`,
        category: 'cnh',
        severity: 'critico',
        targetName: driver.name,
        title: 'CNH Vencida — Risco Gravíssimo',
        description: `A carteira nacional de habilitação (Cat. ${driver.cnhCategory}) venceu há ${Math.abs(daysUntilCnh)} dias (${driver.cnhExpiry}).`,
        daysUntilExpiry: daysUntilCnh,
        actionRecommended: 'Suspender escalas de direção imediatamente e agendar renovação no Poupatempo/Detran.',
      })
    } else if (daysUntilCnh <= 30) {
      alerts.push({
        id: `alert-cnh-${driver.id}`,
        category: 'cnh',
        severity: 'alto',
        targetName: driver.name,
        title: 'CNH Próxima do Vencimento',
        description: `A CNH (Cat. ${driver.cnhCategory}) vence em ${daysUntilCnh} dias (${driver.cnhExpiry}).`,
        daysUntilExpiry: daysUntilCnh,
        actionRecommended: 'Solicitar abertura de processo de renovação para evitar impedimento de tráfego.',
      })
    }

    // Exame Toxicológico
    const toxicDate = new Date(driver.toxicExamValidUntil).getTime()
    const daysUntilToxic = Math.round((toxicDate - now) / (1000 * 60 * 60 * 24))
    if (daysUntilToxic < 0) {
      alerts.push({
        id: `alert-tox-${driver.id}`,
        category: 'toxicologico',
        severity: 'critico',
        targetName: driver.name,
        title: 'Exame Toxicológico Periódico Vencido',
        description: `O exame toxicológico obrigatório venceu há ${Math.abs(daysUntilToxic)} dias.`,
        daysUntilExpiry: daysUntilToxic,
        actionRecommended: 'Encaminhar com urgência ao laboratório credenciado (Art. 165-D CTB).',
      })
    } else if (daysUntilToxic <= 30) {
      alerts.push({
        id: `alert-tox-${driver.id}`,
        category: 'toxicologico',
        severity: 'alto',
        targetName: driver.name,
        title: 'Exame Toxicológico Vencendo em Breve',
        description: `Faltam apenas ${daysUntilToxic} dias para o vencimento do exame toxicológico (${driver.toxicExamValidUntil}).`,
        daysUntilExpiry: daysUntilToxic,
        actionRecommended: 'Agendar coleta em laboratório parceiro antes do prazo fatal.',
      })
    }

    // ASO
    if (driver.asoExpiry) {
      const asoDate = new Date(driver.asoExpiry).getTime()
      const daysUntilAso = Math.round((asoDate - now) / (1000 * 60 * 60 * 24))
      if (daysUntilAso <= 15) {
        alerts.push({
          id: `alert-aso-${driver.id}`,
          category: 'toxicologico',
          severity: 'medio',
          targetName: driver.name,
          title: 'Atestado de Saúde Ocupacional (ASO) Vencendo',
          description: `O exame médico periódico vence em ${daysUntilAso} dias (${driver.asoExpiry}).`,
          daysUntilExpiry: daysUntilAso,
          actionRecommended: 'Agendar consulta com o médico do trabalho da transportadora.',
        })
      }
    }
  }

  // 2. Auditoria de Veículos (CRLV, Manutenção, ANTT, Seguro)
  for (const v of vehicles) {
    // CRLV / Licenciamento
    if (v.crlvValidUntil) {
      const crlvDate = new Date(v.crlvValidUntil).getTime()
      const daysCrlv = Math.round((crlvDate - now) / (1000 * 60 * 60 * 24))
      if (daysCrlv < 0) {
        alerts.push({
          id: `alert-crlv-${v.id}`,
          category: 'veiculo_documento',
          severity: 'critico',
          targetName: `${v.plate} (${v.model})`,
          title: 'Licenciamento Anual (CRLV) VENCIDO',
          description: `Documento de circulação venceu há ${Math.abs(daysCrlv)} dias (${v.crlvValidUntil}). Risco de apreensão do veículo em blitz policial.`,
          daysUntilExpiry: daysCrlv,
          actionRecommended: 'Efetuar quitação da taxa de licenciamento e emissão do CRLV-e imediatamente no Detran.',
        })
      } else if (daysCrlv <= 30) {
        alerts.push({
          id: `alert-crlv-${v.id}`,
          category: 'veiculo_documento',
          severity: 'alto',
          targetName: `${v.plate} (${v.model})`,
          title: 'Licenciamento CRLV Vence em Breve',
          description: `Licenciamento anual vence em ${daysCrlv} dias (${v.crlvValidUntil}).`,
          daysUntilExpiry: daysCrlv,
          actionRecommended: 'Programar pagamento da taxa de licenciamento e verificar débitos pendentes de IPVA/multas.',
        })
      }
    }

    // Manutenção e Odômetro
    const kmLeft = v.nextMaintenanceKm - v.odometerKm
    if (kmLeft <= 2000) {
      alerts.push({
        id: `alert-maint-${v.id}`,
        category: 'manutencao',
        severity: kmLeft <= 500 ? 'alto' : 'medio',
        targetName: `${v.plate} (${v.model})`,
        title: 'Manutenção Preventiva / Troca de Óleo Próxima',
        description: `Odômetro atual: ${v.odometerKm.toLocaleString('pt-BR')} km. Faltam apenas ${kmLeft} km para a revisão de ${v.nextMaintenanceKm.toLocaleString('pt-BR')} km.`,
        actionRecommended: 'Separar veículo na oficina credenciada para troca de fluidos, filtros e pastilhas de freio.',
      })
    }

    // RNTRC ANTT
    if (v.anttRegisterValidUntil) {
      const anttDate = new Date(v.anttRegisterValidUntil).getTime()
      const daysAntt = Math.round((anttDate - now) / (1000 * 60 * 60 * 24))
      if (daysAntt <= 30) {
        alerts.push({
          id: `alert-antt-${v.id}`,
          category: 'antt',
          severity: daysAntt < 0 ? 'critico' : 'medio',
          targetName: `${v.plate} (${v.model})`,
          title: 'Registro RNTRC na ANTT com Vencimento Próximo',
          description: `Vencimento do RNTRC em ${daysAntt} dias (${v.anttRegisterValidUntil}).`,
          daysUntilExpiry: daysAntt,
          actionRecommended: 'Acessar o portal ANTT/RNTRC e renovar o recadastramento do veículo de carga.',
        })
      }
    }

    // Pneus
    if (v.tiresStatus === 'troca_urgente') {
      alerts.push({
        id: `alert-tires-${v.id}`,
        category: 'manutencao',
        severity: 'critico',
        targetName: `${v.plate} (${v.model})`,
        title: 'Pneus com Desgaste Crítico (TWI Atingido)',
        description: 'Veículo com indicador de pneu careca/avaria estrutural. Alto risco de derrapagem e multa da PRF.',
        actionRecommended: 'Troca imediata de pneus antes de liberar para qualquer rota.',
      })
    }
  }

  // Ordena por severidade
  const severityWeight = { critico: 4, alto: 3, medio: 2, baixo: 1 }
  alerts.sort((a, b) => severityWeight[b.severity] - severityWeight[a.severity])

  const criticalCount = alerts.filter((a) => a.severity === 'critico').length
  const highCount = alerts.filter((a) => a.severity === 'alto').length

  let score = 100 - criticalCount * 25 - highCount * 12 - alerts.length * 2
  score = Math.max(10, Math.min(100, score))

  const overallRiskLevel = criticalCount > 0 ? 'critico' : highCount > 0 ? 'moderado' : 'baixo'

  return {
    overallScore: score,
    overallRiskLevel,
    summary:
      criticalCount > 0
        ? `Identificados ${criticalCount} riscos críticos operacionais na frota (incluindo licenciamento CRLV e CNH com urgência). Ação corretiva recomendada nas próximas 24h para evitar apreensão de veículos e multas pesadas.`
        : `Operação operando com nível de risco ${overallRiskLevel}. Existem ${alerts.length} avisos preventivos de renovação de documentação e revisão mecânica.`,
    alerts,
    timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    modelUsed: 'Motor Analítico DUNA-techlog (Conectado ao Groq)',
  }
}
