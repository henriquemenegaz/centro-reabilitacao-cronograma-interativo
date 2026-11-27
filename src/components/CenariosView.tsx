import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ComputedModel, ProjectState, ScenarioConfig } from '../types/model';
import { formatBRL, formatBRLCompact, formatNumber, formatPercent } from '../utils/format';
import { EditableNumber } from './EditableInput';

interface CenariosViewProps {
  state: ProjectState;
  model: ComputedModel;
  selectedScenarioId: string;
  onSelectScenario: (id: string) => void;
  onUpdateBolsaExtension: (bolsaId: string, scenarioId: string, months: number) => void;
  onBulkSetExtension: (scenarioId: string, mode: 'active_full' | 'zero_all') => void;
  onUpdateScenarioConfig: (scenarioId: string, patch: Partial<ScenarioConfig>) => void;
  onAddCustomScenario: () => void;
  onDeleteScenario: (scenarioId: string) => void;
}

export const CenariosView: React.FC<CenariosViewProps> = ({
  state,
  model,
  selectedScenarioId,
  onSelectScenario,
  onUpdateBolsaExtension,
  onBulkSetExtension,
  onUpdateScenarioConfig,
  onAddCustomScenario,
  onDeleteScenario,
}) => {
  const [showMonthlyGrid, setShowMonthlyGrid] = useState(false);

  const sc =
    model.scenarios.find((s) => s.config.id === selectedScenarioId) ?? model.scenarios[0];

  if (!sc) return null;

  const chartData = sc.monthlyFlow.map((m) => ({
    monthLabel: m.monthLabel,
    saidas: Math.round(m.totalOutflows + m.pcPurchase),
    saldoSemPc: Math.round(m.closingBalanceNoPc),
    saldoComPc: Math.round(m.closingBalanceWithPc),
  }));

  return (
    <div className="space-y-6">
      {/* Scenario Selector Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {model.scenarios.map((item) => {
            const active = item.config.id === sc.config.id;
            return (
              <div key={item.config.id} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => onSelectScenario(item.config.id)}
                  className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{item.config.name}</span>
                  <span
                    className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] ${
                      item.isViable
                        ? active
                          ? 'bg-emerald-400/25 text-emerald-100'
                          : 'bg-emerald-100 text-emerald-800'
                        : active
                          ? 'bg-rose-400/30 text-rose-100'
                          : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {item.isViable ? `${item.computersCount} PCs` : 'DÉFICIT'}
                  </span>
                </button>
                {state.scenarios.length > 1 &&
                  item.config.id !== '12m' &&
                  item.config.id !== '18m' && (
                    <button
                      type="button"
                      onClick={() => onDeleteScenario(item.config.id)}
                      className="ml-1 cursor-pointer rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Remover cenário customizado"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={onAddCustomScenario}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-indigo-400 hover:bg-indigo-50/50 hover:text-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Cenário livre
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-slate-600">Meses de prorrogação:</span>
            <EditableNumber
              value={sc.config.extensionMonths}
              onChange={(v) => {
                const m = Math.max(1, Math.min(36, Math.round(v)));
                onUpdateScenarioConfig(sc.config.id, {
                  extensionMonths: m,
                  name: `+${m} meses`,
                });
              }}
              step={1}
              min={1}
              max={36}
              decimals={0}
              className="w-16"
            />
          </div>
          <span className="text-slate-400">|</span>
          <span className="text-slate-600">
            Horizonte: <strong>{sc.horizonMonths} meses</strong> (até {sc.lastMonthLabel})
          </span>
        </div>
      </div>

      {/* Scenario KPI Banner */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div
          className={`rounded-xl border p-3.5 ${
            sc.isViable
              ? 'border-emerald-200 bg-emerald-50/70'
              : 'border-rose-200 bg-rose-50/70'
          }`}
        >
          <div className="text-[11px] font-medium text-slate-600">Situação</div>
          <div
            className={`mt-1 flex items-center gap-1 text-sm font-extrabold ${
              sc.isViable ? 'text-emerald-800' : 'text-rose-800'
            }`}
          >
            {sc.isViable ? (
              <>
                <CheckCircle2 className="h-4 w-4" /> OK
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4" /> DÉFICIT
              </>
            )}
          </div>
          <div className="font-mono-num mt-0.5 text-[10px] text-slate-600">
            Mín: {formatBRL(sc.minMonthlyBalanceWithPc)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Teto (sem PCs)</div>
          <div
            className={`font-mono-num mt-1 text-base font-bold ${
              sc.ceilingClosingBalance >= 0 ? 'text-slate-900' : 'text-rose-700'
            }`}
          >
            {formatBRL(sc.ceilingClosingBalance)}
          </div>
          <div className="font-mono-num mt-0.5 text-[10px] text-slate-500">
            Rend. líq.: {formatBRL(sc.totalNetYieldNoPc)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Disponível p/ PCs</div>
          <div
            className={`font-mono-num mt-1 text-base font-bold ${
              sc.availableForComputers >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {formatBRL(sc.availableForComputers)}
          </div>
          <div className="font-mono-num mt-0.5 text-[10px] text-slate-500">
            Fator cap.: {formatNumber(sc.capitalizationFactor, 4)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Computadores</div>
          <div className="font-mono-num mt-1 text-lg font-extrabold text-indigo-700">
            {sc.computersCount} unid.
          </div>
          <div className="mt-0.5 text-[10px] text-slate-500">
            Compra: {sc.effectivePcMonthLabel}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Residual Pós-Compra</div>
          <div
            className={`font-mono-num mt-1 text-base font-bold ${
              sc.residualAfterPurchase >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {formatBRL(sc.residualAfterPurchase)}
          </div>
          <div className="font-mono-num mt-0.5 text-[10px] text-slate-500">
            Taxa ef.: {formatPercent(sc.effectiveNetMonthlyRate, 4)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Autonomia Folha Ativa</div>
          <div className="font-mono-num mt-1 text-base font-bold text-slate-900">
            {sc.autonomyMonthsIntNoPc}m{' '}
            <span className="text-xs font-normal text-slate-500">
              (c/ {sc.computersInPlan} PCs: {sc.autonomyMonthsIntWithPlanPcs}m)
            </span>
          </div>
          <div className="font-mono-num mt-0.5 text-[10px] text-slate-500">
            Folha 1º mês prorr.: {formatBRL(sc.firstExtensionMonthPayroll)}
          </div>
        </div>
      </div>

      {/* Scenario Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">
          Fluxo Mensal — Cenário {sc.config.name}
        </h3>
        <p className="mb-4 text-xs text-slate-500">
          Barras = saídas mensais (incluindo compra de PCs) · Linhas = saldo acumulado sem e com compra
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 26, left: 6, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis
                tickFormatter={(v: number) => formatBRLCompact(v)}
                tick={{ fontSize: 11, fill: '#64748b' }}
                width={88}
              />
              <Tooltip
                formatter={(value: unknown) =>
                  typeof value === 'number' ? formatBRL(value) : '—'
                }
                contentStyle={{ borderRadius: '10px', borderColor: '#e2e8f0', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <ReferenceLine y={0} stroke="#e11d48" strokeDasharray="4 4" />
              <Bar dataKey="saidas" name="Saídas do mês" fill="#cbd5e1" radius={[3, 3, 0, 0]} />
              <Line
                type="monotone"
                dataKey="saldoSemPc"
                name="Saldo sem PCs (Teto)"
                stroke="#94a3b8"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="saldoComPc"
                name="Saldo com PCs"
                stroke="#4f46e5"
                strokeWidth={2.5}
                dot={{ r: 2.5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bolsas Extension Editor for this Scenario */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Meses Adicionais por Bolsista — {sc.config.name}
            </h3>
            <p className="text-xs text-slate-500">
              Ajuste os meses adicionais na prorrogação (0 remove a bolsa da prorrogação) e veja o impacto instantâneo nos PCs e no caixa.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onBulkSetExtension(sc.config.id, 'active_full')}
              className="cursor-pointer rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              Ativas = {sc.config.extensionMonths}m
            </button>
            <button
              type="button"
              onClick={() => onBulkSetExtension(sc.config.id, 'zero_all')}
              className="cursor-pointer rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              Zerar prorrogação
            </button>
            <button
              type="button"
              onClick={() => setShowMonthlyGrid((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {showMonthlyGrid ? (
                <>
                  Ocultar grade mês a mês <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Ver grade mês a mês <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2.5">Bolsista</th>
                <th className="px-3 py-2.5">Situação</th>
                <th className="px-3 py-2.5 text-right">Valor Mensal</th>
                <th className="px-3 py-2.5 text-right">Orig. (m)</th>
                <th className="px-3 py-2.5 text-right text-indigo-700">Meses Prorr.</th>
                <th className="px-3 py-2.5 text-right">Total Orig.</th>
                <th className="px-3 py-2.5 text-right">Total Prorr.</th>
                <th className="px-3 py-2.5 text-right">Total Geral</th>
                {showMonthlyGrid &&
                  sc.monthlyFlow.map((m) => (
                    <th
                      key={m.monthIndex}
                      className={`px-2 py-2.5 text-right ${
                        m.phase === 'Original' ? 'bg-slate-50' : 'bg-indigo-50/50 text-indigo-700'
                      }`}
                    >
                      {m.monthLabel}
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sc.bolsasSchedule.map((row) => (
                <tr key={row.bolsaId} className="hover:bg-slate-50/70">
                  <td className="sticky left-0 z-10 min-w-[220px] bg-white px-3 py-2 font-semibold text-slate-900">
                    <span className="mr-1.5 font-mono-num text-[10px] text-slate-400">
                      #{row.order}
                    </span>
                    {row.name}
                  </td>
                  <td className="px-3 py-2 text-[11px] text-slate-600">{row.status}</td>
                  <td className="font-mono-num px-3 py-2 text-right text-slate-700">
                    {formatBRL(row.unitValue)}
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right text-slate-700">
                    {formatNumber(row.originalMonths, 1)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <EditableNumber
                      value={row.extensionMonths}
                      onChange={(v) => onUpdateBolsaExtension(row.bolsaId, sc.config.id, v)}
                      step={1}
                      min={0}
                      max={sc.config.extensionMonths}
                      decimals={1}
                      className="w-20"
                    />
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right text-slate-700">
                    {formatBRL(row.originalTotal)}
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right font-semibold text-indigo-700">
                    {formatBRL(row.extensionTotal)}
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right font-bold text-slate-900">
                    {formatBRL(row.grandTotal)}
                  </td>
                  {showMonthlyGrid &&
                    row.monthlyValues.map((val, idx) => (
                      <td
                        key={idx}
                        className={`font-mono-num px-2 py-2 text-right text-[11px] ${
                          val > 0 ? 'text-slate-800' : 'text-slate-300'
                        }`}
                      >
                        {val > 0 ? formatNumber(val, 0) : '—'}
                      </td>
                    ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-900">
                <td colSpan={4} className="sticky left-0 z-10 bg-slate-50 px-3 py-2.5">
                  Total de bolsas ({sc.config.name})
                </td>
                <td className="font-mono-num px-3 py-2.5 text-right text-indigo-700">
                  {formatNumber(sc.sumExtensionMonths, 1)}m
                </td>
                <td className="font-mono-num px-3 py-2.5 text-right">
                  {formatBRL(sc.totalBolsasOriginal)}
                </td>
                <td className="font-mono-num px-3 py-2.5 text-right text-indigo-700">
                  {formatBRL(sc.totalBolsasExtension)}
                </td>
                <td className="font-mono-num px-3 py-2.5 text-right">
                  {formatBRL(sc.totalBolsasOriginal + sc.totalBolsasExtension)}
                </td>
                {showMonthlyGrid &&
                  sc.monthlyFlow.map((m) => (
                    <td key={m.monthIndex} className="font-mono-num px-2 py-2.5 text-right text-[11px]">
                      {formatNumber(m.bolsas, 0)}
                    </td>
                  ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Complete Monthly Cash Flow Statement */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
          <h3 className="text-base font-bold text-slate-900">
            Fluxo Mensal Detalhado da Conta — Passagem 1 (sem PCs) e Passagem 2 (com PCs)
          </h3>
          <p className="text-xs text-slate-500">
            Conferência sem compra vs teto: <strong>{formatBRL(sc.checkFlowNoPcVsCeiling)}</strong> ·
            Conferência com compra vs residual capitalizado:{' '}
            <strong>{formatBRL(sc.checkFlowWithPcVsCapResidual)}</strong>
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2.5">Mês</th>
                <th className="px-3 py-2.5">Fase</th>
                <th className="px-3 py-2.5 text-right">Saldo Inicial</th>
                <th className="px-3 py-2.5 text-right">Repasses</th>
                <th className="px-3 py-2.5 text-right">Bolsas</th>
                <th className="px-3 py-2.5 text-right">DOA</th>
                <th className="px-3 py-2.5 text-right">Não-Bolsa</th>
                <th className="px-3 py-2.5 text-right">Rend. Líq.</th>
                <th className="px-3 py-2.5 text-right">DOA Rend.</th>
                <th className="px-3 py-2.5 text-right">Saldo (s/ PC)</th>
                <th className="px-3 py-2.5 text-right text-indigo-700">Compra PCs</th>
                <th className="px-3 py-2.5 text-right text-indigo-700">Saldo (c/ PC)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sc.monthlyFlow.map((m) => (
                <tr
                  key={m.monthIndex}
                  className={
                    m.pcPurchase > 0
                      ? 'bg-indigo-50/40'
                      : m.closingBalanceWithPc < -0.005
                        ? 'bg-rose-50/40'
                        : 'hover:bg-slate-50/70'
                  }
                >
                  <td className="sticky left-0 z-10 bg-white px-3 py-2 font-semibold text-slate-900">
                    <span className="mr-1.5 font-mono-num text-[10px] text-slate-400">
                      M{m.monthIndex}
                    </span>
                    {m.monthLabel}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        m.phase === 'Original'
                          ? 'bg-slate-100 text-slate-700'
                          : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      {m.phase}
                    </span>
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right text-slate-600">
                    {formatBRL(m.openingBalanceNoPc)}
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right text-emerald-700">
                    {m.transfers > 0 ? formatBRL(m.transfers) : '—'}
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right text-slate-800">
                    {formatBRL(m.bolsas)}
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right text-slate-700">
                    {m.doaContracted + m.doaExtension > 0
                      ? formatBRL(m.doaContracted + m.doaExtension)
                      : '—'}
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right text-slate-700">
                    {m.intlTravel + m.imus + m.otherRubricas > 0
                      ? formatBRL(m.intlTravel + m.imus + m.otherRubricas)
                      : '—'}
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right text-emerald-700">
                    {m.netYieldNoPc > 0 ? formatBRL(m.netYieldNoPc) : '—'}
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right text-amber-700">
                    {m.doaOnYieldNoPc > 0 ? formatBRL(m.doaOnYieldNoPc) : '—'}
                  </td>
                  <td
                    className={`font-mono-num px-3 py-2 text-right font-semibold ${
                      m.closingBalanceNoPc < -0.005 ? 'text-rose-700' : 'text-slate-900'
                    }`}
                  >
                    {formatBRL(m.closingBalanceNoPc)}
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right font-semibold text-indigo-700">
                    {m.pcPurchase > 0 ? formatBRL(m.pcPurchase) : '—'}
                  </td>
                  <td
                    className={`font-mono-num px-3 py-2 text-right font-bold ${
                      m.closingBalanceWithPc < -0.005 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    {formatBRL(m.closingBalanceWithPc)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
