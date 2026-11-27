import React from 'react';
import {
  Calculator,
  Calendar,
  DollarSign,
  Laptop,
  Lock,
  Plane,
  Plus,
  Percent,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { ComputedModel, ProjectParams, ProjectState } from '../types/model';
import { formatBRL, formatMonthLong, formatPercent } from '../utils/format';
import { EditableNumber, TogglePill } from './EditableInput';

interface ParametrosViewProps {
  state: ProjectState;
  model: ComputedModel;
  historicalUnlocked: boolean;
  onToggleHistoricalUnlock: () => void;
  onUpdateParams: (patch: Partial<ProjectParams>) => void;
  onUpdateMeta: (patch: Partial<ProjectState['meta']>) => void;
}

export const ParametrosView: React.FC<ParametrosViewProps> = ({
  state,
  model,
  historicalUnlocked,
  onToggleHistoricalUnlock,
  onUpdateParams,
  onUpdateMeta,
}) => {
  const { params, meta } = state;

  const addTransfer = () => {
    onUpdateParams({
      futureTransfers: [
        ...params.futureTransfers,
        {
          id: `tr-${Date.now()}`,
          month: meta.firstProjectionMonth,
          amount: 0,
          description: 'Repasse adicional',
        },
      ],
    });
  };

  const updateTransfer = (id: string, patch: Partial<ProjectParams['futureTransfers'][0]>) => {
    onUpdateParams({
      futureTransfers: params.futureTransfers.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    });
  };

  const removeTransfer = (id: string) => {
    onUpdateParams({
      futureTransfers: params.futureTransfers.filter((t) => t.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      {/* Legend Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3 text-xs text-slate-700">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold text-slate-900">Legenda da planilha:</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-amber-400 bg-amber-100" />
            <strong className="text-blue-700">Amarelo / azul:</strong> campo editável
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-sky-300 bg-sky-100" />
            <strong>Azul claro:</strong> referência histórica (PDF)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-slate-300 bg-white" />
            <strong>Branco:</strong> calculado automaticamente
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleHistoricalUnlock}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
            historicalUnlocked
              ? 'border-amber-400 bg-amber-100 text-amber-900'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {historicalUnlocked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
          {historicalUnlocked ? 'Datas estruturais desbloqueadas' : 'Desbloquear datas estruturais'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Card 1: Yield & Operating Mode */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Percent className="h-4 w-4 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">
              Rendimento das Aplicações Financeiras
            </h3>
          </div>

          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Considerar rendimento futuro na projeção?
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  <strong>Sim</strong> = Planejamento pessoal (compõe rendimentos mês a mês) ·{' '}
                  <strong>Não</strong> = Pedido oficial FINATEC (usa apenas o saldo atual de{' '}
                  {formatBRL(model.orcado.accountBalanceFormula)}).
                </p>
              </div>
              <TogglePill
                checked={params.considerFutureYield}
                onChange={(v) => onUpdateParams({ considerFutureYield: v })}
                labelTrue="Sim (Pessoal)"
                labelFalse="Não (FINATEC)"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Origem da taxa mensal líquida adotada
              </label>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  {
                    id: 'full' as const,
                    title: 'Período completo',
                    desc: `${formatPercent(model.rendimento.monthlyNetRateFull, 4)} a.m. (com IOF)`,
                  },
                  {
                    id: 'no_iof' as const,
                    title: 'Sem IOF (abr–out)',
                    desc: `${formatPercent(model.rendimento.monthlyNetRateNoIof, 4)} a.m.`,
                  },
                  {
                    id: 'custom' as const,
                    title: 'Personalizada',
                    desc: 'Digite sua taxa',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateParams({
                        yieldRateMode: opt.id,
                        customYieldRateMonthly:
                          opt.id === 'full'
                            ? model.rendimento.monthlyNetRateFull
                            : opt.id === 'no_iof'
                              ? model.rendimento.monthlyNetRateNoIof
                              : params.customYieldRateMonthly,
                      })
                    }
                    className={`cursor-pointer rounded-xl border p-3 text-left transition-all ${
                      params.yieldRateMode === opt.id
                        ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-200'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">{opt.title}</div>
                    <div className="font-mono-num mt-0.5 text-[11px] text-slate-600">
                      {opt.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3">
              <div>
                <div className="text-sm font-medium text-slate-800">
                  Taxa mensal adotada (% a.m.)
                </div>
                <div className="text-xs text-slate-500">
                  Taxa líquida efetiva após DOA s/ rendimento:{' '}
                  <strong className="font-mono-num text-indigo-700">
                    {formatPercent(
                      params.considerFutureYield
                        ? model.adoptedYieldRateMonthly *
                            (1 - (params.doaOnFutureYield ? params.doaYieldRate : 0))
                        : 0,
                      4
                    )}{' '}
                    a.m.
                  </strong>
                </div>
              </div>
              <EditableNumber
                value={model.adoptedYieldRateMonthly * 100}
                onChange={(pct) =>
                  onUpdateParams({
                    yieldRateMode: 'custom',
                    customYieldRateMonthly: pct / 100,
                  })
                }
                step={0.01}
                min={0}
                max={10}
                decimals={4}
                suffix="% a.m."
                className="w-36"
              />
            </div>
          </div>
        </section>

        {/* Card 2: DOA / Finatec */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Calculator className="h-4 w-4 text-amber-600" />
            <h3 className="text-base font-bold text-slate-900">
              DOA / Taxa Administrativa FINATEC
            </h3>
          </div>

          <div className="mt-4 space-y-3 text-sm">
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-sky-50/70 p-3 text-xs">
              <div>
                <span className="text-slate-500">Parcelas pagas</span>
                <div className="font-mono-num font-bold text-slate-900">
                  {model.doaPaidCount} de {params.doaTotalInstallments}
                </div>
              </div>
              <div>
                <span className="text-slate-500">Restantes</span>
                <div className="font-mono-num font-bold text-slate-900">
                  {model.doaRemainingCount} parcelas
                </div>
              </div>
              <div>
                <span className="text-slate-500">Saldo contratado</span>
                <div className="font-mono-num font-bold text-slate-900">
                  {formatBRL(model.doaRemainingValue)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium text-slate-800">
                  Pagar parcelas restantes da DOA já contratada?
                </div>
                <div className="text-xs text-slate-500">
                  Inicia no mês {params.doaNextInstallmentMonth} (dez/2026) até jun/2027
                </div>
              </div>
              <TogglePill
                checked={params.payRemainingContractedDoa}
                onChange={(v) => onUpdateParams({ payRemainingContractedDoa: v })}
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium text-slate-800">
                  Cobrar DOA adicional nos meses de prorrogação?
                </div>
                <div className="text-xs text-slate-500">Padrão Não (DOA contratada até 10/07/27)</div>
              </div>
              <TogglePill
                checked={params.chargeAdditionalDoaOnExtension}
                onChange={(v) => onUpdateParams({ chargeAdditionalDoaOnExtension: v })}
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="text-slate-700">Valor mensal da DOA adicional (se ligada)</div>
              <EditableNumber
                value={params.additionalDoaMonthly}
                onChange={(v) => onUpdateParams({ additionalDoaMonthly: v })}
                step={100}
                min={0}
                prefix="R$"
                className="w-40"
                disabled={!params.chargeAdditionalDoaOnExtension}
              />
            </div>

            <div className="border-t border-slate-100 pt-3 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="font-medium text-slate-800">DOA incide sobre rendimento futuro?</div>
                <TogglePill
                  checked={params.doaOnFutureYield}
                  onChange={(v) => onUpdateParams({ doaOnFutureYield: v })}
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-slate-800">
                    DOA incide sobre rendimento já acumulado não incorporado?
                  </div>
                  <div className="text-xs text-slate-500">
                    Base atual:{' '}
                    <strong className="font-mono-num">
                      {formatBRL(model.orcado.unincorporatedYield)}
                    </strong>{' '}
                    → DOA no mês 1:{' '}
                    <strong className="font-mono-num">
                      {formatBRL(
                        params.doaOnAccumulatedYield
                          ? model.orcado.unincorporatedYield * params.doaYieldRate
                          : 0
                      )}
                    </strong>
                  </div>
                </div>
                <TogglePill
                  checked={params.doaOnAccumulatedYield}
                  onChange={(v) => onUpdateParams({ doaOnAccumulatedYield: v })}
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="font-medium text-slate-800">Alíquota da DOA sobre rendimento</div>
                <EditableNumber
                  value={params.doaYieldRate * 100}
                  onChange={(pct) => onUpdateParams({ doaYieldRate: pct / 100 })}
                  step={0.5}
                  min={0}
                  max={100}
                  decimals={2}
                  suffix="%"
                  className="w-32"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Card 3: International Travel */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Plane className="h-4 w-4 text-pink-600" />
              <h3 className="text-base font-bold text-slate-900">Viagens Internacionais</h3>
            </div>
            <span className="font-mono-num rounded-full bg-pink-50 px-3 py-1 text-xs font-bold text-pink-700">
              Total: {formatBRL(model.intlTravelTotal)}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
            <div className="space-y-2.5 rounded-xl bg-slate-50 p-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Passagens Internacionais
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-600">Total do projeto (qtde)</span>
                <EditableNumber
                  value={params.intlTicketsTotal}
                  onChange={(v) => onUpdateParams({ intlTicketsTotal: v })}
                  step={1}
                  min={0}
                  decimals={0}
                  className="w-24"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-600">Já compradas (descontar)</span>
                <EditableNumber
                  value={params.intlTicketsPlanned}
                  onChange={(v) => onUpdateParams({ intlTicketsPlanned: v })}
                  step={1}
                  min={0}
                  decimals={0}
                  className="w-24"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-600">Valor unitário (R$)</span>
                <EditableNumber
                  value={params.intlTicketUnitPrice}
                  onChange={(v) => onUpdateParams({ intlTicketUnitPrice: v })}
                  step={500}
                  min={0}
                  prefix="R$"
                  className="w-32"
                />
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-xs font-semibold">
                <span>A projetar ({model.intlTicketsToProject} unid.)</span>
                <span className="font-mono-num text-slate-900">
                  {formatBRL(model.intlTicketsCost)}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl bg-slate-50 p-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Diárias Internacionais
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-600">Total do projeto (qtde)</span>
                <EditableNumber
                  value={params.intlPerDiemTotal}
                  onChange={(v) => onUpdateParams({ intlPerDiemTotal: v })}
                  step={1}
                  min={0}
                  decimals={0}
                  className="w-24"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-600">Já pagas no extrato</span>
                <EditableNumber
                  value={params.intlPerDiemAlreadyPaid}
                  onChange={(v) => onUpdateParams({ intlPerDiemAlreadyPaid: v })}
                  step={1}
                  min={0}
                  decimals={0}
                  className="w-24"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-600">Valor diária (US$)</span>
                <EditableNumber
                  value={params.intlPerDiemUsd}
                  onChange={(v) => onUpdateParams({ intlPerDiemUsd: v })}
                  step={10}
                  min={0}
                  prefix="US$"
                  className="w-28"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-600">Cotação dólar (R$/US$)</span>
                <EditableNumber
                  value={params.usdBrlRate}
                  onChange={(v) => onUpdateParams({ usdBrlRate: v })}
                  step={0.1}
                  min={0}
                  prefix="R$"
                  className="w-28"
                />
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-xs font-semibold">
                <span>A projetar ({model.intlPerDiemToProject} diárias)</span>
                <span className="font-mono-num text-slate-900">
                  {formatBRL(model.intlPerDiemCost)}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Card 4: Non-scholarship spread & Computers */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Laptop className="h-4 w-4 text-sky-600" />
            <h3 className="text-base font-bold text-slate-900">
              Rubricas Não-Bolsa & Computadores
            </h3>
          </div>

          <div className="mt-4 space-y-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium text-slate-800">
                  Meses para diluir rubricas não-bolsa (a partir de {formatMonthLong(meta.firstProjectionMonth)})
                </div>
                <div className="text-xs text-slate-500">
                  Rateia viagens, IMUs e demais rubricas em parcelas iguais (afeta rendimento médio).
                </div>
              </div>
              <EditableNumber
                value={params.nonScholarshipSpreadMonths}
                onChange={(v) => onUpdateParams({ nonScholarshipSpreadMonths: Math.max(1, Math.round(v)) })}
                step={1}
                min={1}
                max={36}
                decimals={0}
                suffix="meses"
                className="w-32"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium text-slate-800">Preço unitário do computador individual</div>
                <div className="text-xs text-slate-500">Plano de trabalho: R$ 15.000,00 cada</div>
              </div>
              <EditableNumber
                value={params.computerUnitPrice}
                onChange={(v) => onUpdateParams({ computerUnitPrice: v })}
                step={500}
                min={0}
                prefix="R$"
                className="w-36"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium text-slate-800">Computadores já previstos no plano</div>
                <div className="text-xs text-slate-500">Referência p/ autonomia com reserva de PCs</div>
              </div>
              <EditableNumber
                value={params.computersInPlan}
                onChange={(v) => onUpdateParams({ computersInPlan: Math.max(0, Math.round(v)) })}
                step={1}
                min={0}
                decimals={0}
                suffix="unid."
                className="w-32"
              />
            </div>

            <div className="space-y-2 rounded-xl bg-slate-50 p-3.5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-slate-800">
                    Mês da compra dos computadores (nº na projeção)
                  </div>
                  <div className="text-xs text-slate-500">
                    1 = {formatMonthLong(meta.firstProjectionMonth)}, {model.originalMonthsCount} ={' '}
                    {formatMonthLong(meta.lastOriginalMonth)}, 99 = último mês do cenário (teto)
                  </div>
                </div>
                <EditableNumber
                  value={params.computerPurchaseMonth}
                  onChange={(v) => onUpdateParams({ computerPurchaseMonth: Math.max(1, Math.round(v)) })}
                  step={1}
                  min={1}
                  max={99}
                  decimals={0}
                  className="w-24"
                />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  { label: 'Mês 1 (nov/26)', value: 1 },
                  { label: `Mês ${model.originalMonthsCount} (jun/27 — padrão)`, value: model.originalMonthsCount },
                  { label: 'Mês 99 (Último mês / Teto)', value: 99 },
                ].map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => onUpdateParams({ computerPurchaseMonth: preset.value })}
                    className={`cursor-pointer rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                      params.computerPurchaseMonth === preset.value
                        ? 'border-indigo-400 bg-indigo-100 text-indigo-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Card 5: Future Transfers */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-emerald-600" />
              <h3 className="text-base font-bold text-slate-900">Repasses Futuros Previstos</h3>
            </div>
            <button
              type="button"
              onClick={addTransfer}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar repasse
            </button>
          </div>

          <div className="mt-4">
            {params.futureTransfers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-500">
                Nenhum repasse futuro cadastrado (padrão da planilha: parcela única já recebida de{' '}
                {formatBRL(state.historical.pdfReceitas)}). Clique em{' '}
                <strong>Adicionar repasse</strong> caso deseje simular novas entradas.
              </div>
            ) : (
              <div className="space-y-2.5">
                {params.futureTransfers.map((tr) => (
                  <div
                    key={tr.id}
                    className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                  >
                    <input
                      type="month"
                      value={tr.month}
                      onChange={(e) => updateTransfer(tr.id, { month: e.target.value })}
                      className="rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-medium text-blue-700"
                    />
                    <input
                      type="text"
                      value={tr.description}
                      onChange={(e) => updateTransfer(tr.id, { description: e.target.value })}
                      placeholder="Descrição"
                      className="min-w-32 flex-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800"
                    />
                    <EditableNumber
                      value={tr.amount}
                      onChange={(v) => updateTransfer(tr.id, { amount: v })}
                      step={1000}
                      min={0}
                      prefix="R$"
                      className="w-36"
                    />
                    <button
                      type="button"
                      onClick={() => removeTransfer(tr.id)}
                      className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Remover repasse"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Card 6: Structural Dates */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-600" />
              <h3 className="text-base font-bold text-slate-900">Datas e Período Estrutural</h3>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {model.originalMonthsCount} meses originais
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <div>
              <label className="font-medium text-slate-600">Data-base da projeção</label>
              <input
                type="date"
                disabled={!historicalUnlocked}
                value={meta.baseDate}
                onChange={(e) => onUpdateMeta({ baseDate: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-num text-sm disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>
            <div>
              <label className="font-medium text-slate-600">Data do saldo e extrato</label>
              <input
                type="date"
                disabled={!historicalUnlocked}
                value={meta.statementDate}
                onChange={(e) => onUpdateMeta({ statementDate: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-num text-sm disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>
            <div>
              <label className="font-medium text-slate-600">Primeiro mês projetado</label>
              <input
                type="month"
                disabled={!historicalUnlocked}
                value={meta.firstProjectionMonth}
                onChange={(e) => onUpdateMeta({ firstProjectionMonth: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-num text-sm disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>
            <div>
              <label className="font-medium text-slate-600">Último mês do período original</label>
              <input
                type="month"
                disabled={!historicalUnlocked}
                value={meta.lastOriginalMonth}
                onChange={(e) => onUpdateMeta({ lastOriginalMonth: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-num text-sm disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
