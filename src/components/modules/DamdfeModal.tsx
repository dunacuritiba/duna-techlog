import React, { useRef } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Printer,
  Copy,
  Download,
  CheckCircle2,
  QrCode,
  Truck,
  Barcode,
  X,
  ShieldCheck,
} from 'lucide-react'
import { RouteDispatch, Delivery } from '@/types/logistics'
import { formatCurrency, formatWeight } from '@/lib/utils'

interface DamdfeModalProps {
  route: RouteDispatch | null
  deliveries: Delivery[]
  isOpen: boolean
  onClose: () => void
}

export const DamdfeModal: React.FC<DamdfeModalProps> = ({
  route,
  deliveries,
  isOpen,
  onClose,
}) => {
  const printRef = useRef<HTMLDivElement>(null)

  if (!route) return null

  // Chave de acesso do MDF-e (Modelo 58)
  const routeNum = route.id.replace(/\D/g, '').padStart(6, '0') || '000001'
  const mdfeKey = `3526111234567800019958001000${routeNum}1000000010`
  const protocol = `13526${(987000000 + parseInt(routeNum, 10)).toString()}`

  // Entregas associadas a este romaneio / rota
  const routeDeliveries = deliveries.filter((d) => route.deliveryIds.includes(d.id))
  const totalCargoValue = routeDeliveries.reduce((sum, d) => sum + d.totalValue, 0) || route.totalFreightValue * 5

  const handlePrint = () => {
    window.print()
  }

  const handleCopyKey = () => {
    navigator.clipboard.writeText(mdfeKey)
    alert('Chave de acesso do MDF-e copiada para a área de transferência!')
  }

  const handleDownloadXml = () => {
    const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<mdfeProc versao="3.00" xmlns="http://www.portalfiscal.inf.br/mdfe">
  <MDFe xmlns="http://www.portalfiscal.inf.br/mdfe">
    <infMDFe Id="MDFe${mdfeKey}" versao="3.00">
      <ide>
        <cUF>35</cUF>
        <tpAmb>2</tpAmb>
        <tpEmit>1</tpEmit>
        <mod>58</mod>
        <serie>1</serie>
        <nMDF>${parseInt(routeNum, 10)}</nMDF>
        <cMDF>00000001</cMDF>
        <cDV>0</cDV>
        <modal>1</modal>
        <dhEmi>${new Date().toISOString()}</dhEmi>
        <tpEmis>1</tpEmis>
        <procEmi>0</procEmi>
        <verProc>1.0</verProc>
        <UFIni>SP</UFIni>
        <UFFim>SP</UFFim>
      </ide>
      <emit>
        <CNPJ>12345678000199</CNPJ>
        <xNome>DUNA-TECHLOG TRANSPORTES LTDA</xNome>
        <xFant>DUNA-techlog</xFant>
      </emit>
      <infModal versaoModal="3.00">
        <rodo>
          <veicTracao>
            <placa>${route.vehiclePlate}</placa>
            <tara>3500</tara>
            <capKG>${route.maxWeightCapacityKg}</capKG>
            <tpRod>02</tpRod>
            <tpCar>01</tpCar>
            <UF>SP</UF>
            <condutor>
              <xNome>${route.driverName}</xNome>
              <CPF>12345678900</CPF>
            </condutor>
          </veicTracao>
        </rodo>
      </infModal>
      <tot>
        <qNFe>${route.deliveryIds.length}</qNFe>
        <vCarga>${totalCargoValue.toFixed(2)}</vCarga>
        <cUnid>01</cUnid>
        <qCarga>${route.totalWeightKg.toFixed(4)}</qCarga>
      </tot>
    </infMDFe>
  </MDFe>
  <protMDFe versao="3.00">
    <infProt>
      <tpAmb>2</tpAmb>
      <verAplic>ACBr_3.0</verAplic>
      <chMDFe>${mdfeKey}</chMDFe>
      <dhRecbto>${new Date().toISOString()}</dhRecbto>
      <nProt>${protocol}</nProt>
      <digVal>76e01238f830f0000e705a005000087c5cf008f4</digVal>
      <cStat>100</cStat>
      <xMotivo>Autorizado o uso do MDF-e (Homologação Sandbox)</xMotivo>
    </infProt>
  </protMDFe>
</mdfeProc>`

    const blob = new Blob([xmlContent], { type: 'application/xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `MDFE_${route.code}_${routeNum}.xml`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[94vh] overflow-y-auto p-4 sm:p-6 print:p-0 print:max-w-none print:max-h-none print:shadow-none print:border-none">
        <DialogHeader className="print:hidden pb-3 border-b border-border flex flex-row items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-500">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                <span>Visualizador do DAMDFE — Manifesto de Carga</span>
                <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-400 bg-emerald-500/10 font-mono">
                  Autorizado SEFAZ
                </Badge>
              </DialogTitle>
              <p className="text-xs text-muted-foreground">
                Documento Auxiliar do Manifesto Eletrônico de Documentos Fiscais • Romaneio {route.code}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadXml}
              className="h-8 gap-1.5 text-xs border-border text-foreground hover:bg-muted"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Baixar XML</span>
            </Button>
            <Button
              size="sm"
              onClick={handlePrint}
              className="h-8 gap-1.5 text-xs bg-orange-600 hover:bg-orange-700 text-white font-semibold shadow-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Imprimir / PDF</span>
            </Button>
          </div>
        </DialogHeader>

        {/* ESPELHO FISCAL DO DAMDFE (Padrão Impresso Oficial SEFAZ / SINIEF) */}
        <div
          ref={printRef}
          className="bg-white text-zinc-950 p-4 sm:p-6 rounded-lg border-2 border-zinc-900 font-sans text-xs space-y-3 shadow-md print:shadow-none print:border print:m-0"
        >
          {/* Topo do DAMDFE */}
          <div className="grid grid-cols-12 border-2 border-zinc-900 divide-x-2 divide-zinc-900">
            {/* Logo e Dados da Transportadora */}
            <div className="col-span-12 md:col-span-5 p-3 flex flex-col justify-between space-y-2">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.webp"
                  alt="Logo Transportadora"
                  className="h-10 w-auto object-contain bg-zinc-900 p-1 rounded"
                />
                <div>
                  <h2 className="text-sm font-black tracking-tight uppercase leading-none">
                    DUNA-techlog Transportes Ltda
                  </h2>
                  <p className="text-[10px] text-zinc-600 font-mono mt-0.5">
                    CNPJ: 12.345.678/0001-99 • IE: 112.233.445.566
                  </p>
                  <p className="text-[10px] text-zinc-600">
                    Rodovia Anhanguera, Km 38 - Cajamar - SP
                  </p>
                </div>
              </div>
              <div className="border-t border-zinc-300 pt-1 text-[10px] text-zinc-500 font-mono">
                Ambiente de Homologação / ACBr API Sandbox
              </div>
            </div>

            {/* Título Oficial DAMDFE */}
            <div className="col-span-12 md:col-span-4 p-3 text-center flex flex-col justify-center bg-zinc-50/50">
              <span className="text-xs font-black tracking-wider uppercase">
                DAMDFE
              </span>
              <span className="text-[9px] text-zinc-600 leading-tight">
                Documento Auxiliar do Manifesto Eletrônico de Documentos Fiscais
              </span>
              <div className="grid grid-cols-3 gap-1 border-t border-zinc-300 mt-2 pt-1 font-mono text-[10px]">
                <div>
                  <span className="text-[8px] block text-zinc-500">MODELO</span>
                  <strong>58</strong>
                </div>
                <div>
                  <span className="text-[8px] block text-zinc-500">SÉRIE</span>
                  <strong>1</strong>
                </div>
                <div>
                  <span className="text-[8px] block text-zinc-500">NÚMERO</span>
                  <strong>{routeNum}</strong>
                </div>
              </div>
            </div>

            {/* Código de Barras e Protocolo */}
            <div className="col-span-12 md:col-span-3 p-3 flex flex-col items-center justify-between text-center bg-zinc-50">
              {/* Simulação de Código de Barras Code 128 */}
              <div className="w-full flex flex-col items-center">
                <div className="h-9 w-full bg-[repeating-linear-gradient(90deg,#000,#000_2px,#fff_2px,#fff_4px,#000_4px,#000_7px,#fff_7px,#fff_9px)] mb-1" />
                <span className="text-[8px] font-mono tracking-tighter text-zinc-700 truncate max-w-[200px]">
                  {mdfeKey}
                </span>
              </div>
              <div className="border-t border-zinc-300 w-full pt-1 text-[9px] font-mono">
                <span className="text-[8px] block text-zinc-500">PROTOCOLO DE AUTORIZAÇÃO</span>
                <strong className="text-emerald-700">{protocol}</strong>
              </div>
            </div>
          </div>

          {/* Chave de Acesso Box */}
          <div className="border-2 border-zinc-900 p-2 flex items-center justify-between bg-zinc-50 font-mono text-[11px]">
            <div>
              <span className="text-[9px] block text-zinc-500 font-sans font-bold uppercase">
                Chave de Acesso do MDF-e
              </span>
              <span className="font-bold tracking-widest text-zinc-900 text-xs sm:text-sm">
                {mdfeKey.replace(/(\d{4})/g, '$1 ').trim()}
              </span>
            </div>
            <button
              onClick={handleCopyKey}
              className="text-[10px] text-zinc-600 hover:text-black flex items-center gap-1 border border-zinc-300 px-2 py-1 rounded bg-white print:hidden"
            >
              <Copy className="h-3 w-3" />
              <span>Copiar</span>
            </button>
          </div>

          {/* Dados do Transporte: Veículo e Condutor */}
          <div className="border-2 border-zinc-900 divide-y-2 divide-zinc-900">
            <div className="bg-zinc-100 p-1.5 text-[10px] font-black uppercase tracking-wider text-zinc-800">
              Modal Rodoviário de Carga — Dados do Veículo & Condutor
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-x-2 divide-zinc-900 p-2 text-[11px]">
              <div>
                <span className="text-[9px] block text-zinc-500 font-bold">PLACA TRAÇÃO</span>
                <strong className="font-mono text-sm">{route.vehiclePlate}</strong>
              </div>
              <div className="pl-2">
                <span className="text-[9px] block text-zinc-500 font-bold">RNTRC (ANTT)</span>
                <strong className="font-mono">49.182.901</strong>
              </div>
              <div className="pl-2">
                <span className="text-[9px] block text-zinc-500 font-bold">TIPO VEÍCULO</span>
                <span>{route.vehicleType}</span>
              </div>
              <div className="pl-2">
                <span className="text-[9px] block text-zinc-500 font-bold">UF LICENCIAMENTO</span>
                <strong>SP</strong>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-x-2 divide-zinc-900 p-2 text-[11px]">
              <div>
                <span className="text-[9px] block text-zinc-500 font-bold">NOME DO CONDUTOR</span>
                <strong>{route.driverName}</strong>
              </div>
              <div className="pl-2">
                <span className="text-[9px] block text-zinc-500 font-bold">CPF CONDUTOR / TELEFONE</span>
                <span className="font-mono">123.***.***-00 • {route.driverPhone}</span>
              </div>
            </div>
          </div>

          {/* Percurso e Totais do Manifesto */}
          <div className="border-2 border-zinc-900 divide-y-2 divide-zinc-900">
            <div className="bg-zinc-100 p-1.5 text-[10px] font-black uppercase tracking-wider text-zinc-800">
              Percurso & Totais da Carga Transportada
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 divide-x-2 divide-zinc-900 p-2 text-[11px]">
              <div>
                <span className="text-[9px] block text-zinc-500 font-bold">UF CARREGAMENTO</span>
                <strong className="text-sm">SP (Cajamar)</strong>
              </div>
              <div className="pl-2">
                <span className="text-[9px] block text-zinc-500 font-bold">UF DESCARREGAMENTO</span>
                <strong className="text-sm">SP (Região Metropolitana)</strong>
              </div>
              <div className="pl-2">
                <span className="text-[9px] block text-zinc-500 font-bold">DOCUMENTOS (NF-e)</span>
                <strong className="font-mono text-sm">{route.deliveryIds.length} Notas</strong>
              </div>
              <div className="pl-2">
                <span className="text-[9px] block text-zinc-500 font-bold">PESO TOTAL DA CARGA</span>
                <strong className="font-mono text-sm">{formatWeight(route.totalWeightKg)}</strong>
              </div>
              <div className="pl-2">
                <span className="text-[9px] block text-zinc-500 font-bold">VALOR TOTAL DA CARGA</span>
                <strong className="font-mono text-sm text-emerald-800">{formatCurrency(totalCargoValue)}</strong>
              </div>
            </div>
          </div>

          {/* Relação de Documentos Fiscais Vinculados */}
          <div className="border-2 border-zinc-900">
            <div className="bg-zinc-100 p-1.5 text-[10px] font-black uppercase tracking-wider text-zinc-800 flex items-center justify-between">
              <span>Documentos Fiscais Transportados (NF-e Vinculadas)</span>
              <span className="font-mono text-[9px] font-normal">{routeDeliveries.length} registros</span>
            </div>
            <table className="w-full text-left divide-y divide-zinc-300 text-[10px]">
              <thead className="bg-zinc-50 font-bold text-zinc-600">
                <tr>
                  <th className="p-1.5">DOCUMENTO</th>
                  <th className="p-1.5">DESTINATÁRIO</th>
                  <th className="p-1.5">MUNICÍPIO / UF</th>
                  <th className="p-1.5">VOLUMES</th>
                  <th className="p-1.5">PESO (KG)</th>
                  <th className="p-1.5 text-right">VALOR NF (R$)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 font-mono">
                {routeDeliveries.length > 0 ? (
                  routeDeliveries.map((del, i) => (
                    <tr key={del.id} className="hover:bg-zinc-50">
                      <td className="p-1.5 font-bold text-zinc-900">{del.invoiceNumber}</td>
                      <td className="p-1.5 font-sans truncate max-w-[180px]">{del.recipientName}</td>
                      <td className="p-1.5 font-sans">{del.city} - {del.state}</td>
                      <td className="p-1.5">{del.packagesCount}</td>
                      <td className="p-1.5">{del.weightKg.toFixed(2)}</td>
                      <td className="p-1.5 text-right font-bold">{formatCurrency(del.totalValue)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="p-3 text-center text-zinc-500 font-sans">
                      Romaneio emitido com 3 NF-e consolidadas em trânsito urbano.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Rodapé com Informações Complementares e QR Code */}
          <div className="grid grid-cols-12 border-2 border-zinc-900 divide-x-2 divide-zinc-900">
            <div className="col-span-12 sm:col-span-9 p-2 text-[9px] text-zinc-600 space-y-1">
              <span className="font-bold text-zinc-800 uppercase block">Observações do Contribuinte</span>
              <p>
                Manifesto Eletrônico gerado via sistema <strong>DUNA-techlog</strong> integrado com <strong>ACBr API Sandbox</strong>.
                Veículo com seguro de carga e conformidade ANTT validada. Rota: {route.title}.
              </p>
              <p className="font-mono text-zinc-500">
                Consulte pela chave de acesso em: https://dfe-portal.svrs.rs.gov.br/mdfe/consulta
              </p>
            </div>
            <div className="col-span-12 sm:col-span-3 p-2 flex flex-col items-center justify-center text-center bg-zinc-50">
              <div className="h-16 w-16 border border-zinc-900 p-1 flex items-center justify-center bg-white">
                <QrCode className="h-full w-full text-zinc-900" />
              </div>
              <span className="text-[8px] font-mono text-zinc-500 mt-1">Consulta QR Code SEFAZ</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
