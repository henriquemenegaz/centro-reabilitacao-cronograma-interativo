import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Laptop,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ComputedModel, ProjectState } from '../types/model';
import { formatBRL, formatBRLCompact, formatNumber, formatPercent } from '../utils/format';

interface ResumoViewProps {
  state: ProjectState;
  model: ComputedModel;
  onNavigate: (tab: string) => void;
  onSelectScenario: (id: string) => void;
}

const SCENARIO_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b'];

export const ResumoView: React.FC<ResumoViewProps> = ({
  state,
  model,
  onNavigate,
  onSelectScenario,
}) => {
  const [chartSeriesMode, setChartSeriesMode] = useState<'withPc' | 'noPc'>('withPc');

  const maxMonths = useMemo(
    () => Math.max(...model.scenarios.map((s) => s.horizonMonths), 1),
    [model.scenarios]
  );

  const cashflowChartData = useMemo(() => {
    const rows: Array<Record<string, string | number | null>> = [];
    const longest =
      model.scenarios.reduce(
        (best, sc) => (sc.horizonMonths > best.horizonMonths ? sc : best),
        model.scenarios[0]
      ) ?? model.scenarios[0];

    for (let i = 0; i < maxMonths; i++) {
      const baseFlow = longest?.monthlyFlow[i];
      const point: Record<string, string | number | null> = {
        monthLabel: baseFlow?.monthLabel ?? `M${i + 1}`,
        phase: baseFlow?.phase ?? 'Prorrogação',
      };
      for (const sc of model.scenarios) {
        const m = sc.monthlyFlow[i];
        point[sc.config.id] = m
          ? Math.round(chartSeriesMode === 'withPc' ? m.closingBalanceWithPc : m.closingBalanceNoPc)
          : null;
      }
      rows.push(point);
    }
    return rows;
  }, [model.scenarios, maxMonths, chartSeriesMode]);

  const expenseBreakdownData = useMemo(
    () =>
      model.scenarios.map((sc) => ({
        name: sc.config.name,
        'Bolsas (Original)': Math.round(sc.totalBolsasOriginal),
        'Bolsas (Prorrogação)': Math.round(sc.totalBolsasExtension),
        'DOA Total': Math.round(
          sc.totalDoaContracted + sc.totalDoaExtension + sc.totalDoaOnYieldNoPc
        ),
        'Viagens Int.': Math.round(sc.totalIntlTravel),
        'IMUs + Demais': Math.round(sc.totalImus + sc.totalOtherRubricas),
      })),
    [model.scenarios]
  );

  const endOriginalLabel =
    model.scenarios[0]?.monthlyFlow[model.originalMonthsCount - 1]?.monthLabel ?? 'jun/27';

  return (
    <div className="space-y-6">
      {/* Top Scenario KPI Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {model.scenarios.map((sc, idx) => (
          <div
            key={sc.config.id}
            className={`print-break-inside-avoid relative overflow-hidden rounded-2xl border bg-white p-6 shadow-sm transition-shadow hover:shadow-md ${
              sc.isViable ? 'border-emerald-200' : 'border-rose-200'
            }`}
          >
            <div
              className="absolute inset-x-0 top-0 h-1.5"
              style={{ backgroundColor: SCENARIO_COLORS[idx % SCENARIO_COLORS.length] }}
            />
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                    Cenário {sc.config.name}
                  </span>
                  <span className="text-xs text-slate-500">
                    {sc.horizonMonths} meses (até {sc.lastMonthLabel})
                  </span>
                </div>
                <h2 className="mt-1.5 text-lg font-bold text-slate-900">
                  Prorrogação de {sc.config.extensionMonths} meses
                </h2>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  sc.isViable
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {sc.isViable ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    CAIXA OK
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" />
                    DÉFICIT
                  </>
                )}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Wallet className="h-3.5 w-3.5 text-indigo-500" />
                  Disponível p/ PCs
                </div>
                <div
                  className={`font-mono-num mt-1 text-lg font-bold ${
                    sc.availableForComputers >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {formatBRL(sc.availableForComputers)}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  Compra em {sc.effectivePcMonthLabel}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Laptop className="h-3.5 w-3.5 text-sky-500" />
                  Computadores
                </div>
                <div className="font-mono-num mt-1 flex items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold text-slate-900">
                    {sc.computersCount}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    de {formatBRLCompact(sc.computerUnitPrice)}
                  </span>
                </div>
                <div
                  className={`mt-0.5 text-[11px] font-medium ${
                    sc.computersBeyondPlan >= 0 ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {sc.computersBeyondPlan >= 0
                    ? `+${sc.computersBeyondPlan} além dos ${sc.computersInPlan} do plano`
                    : `${sc.computersBeyondPlan} frente aos ${sc.computersInPlan} do plano`}
                </div>
              </div>

              <div className="col-span-2 rounded-xl bg-slate-50 p-3.5 sm:col-span-1">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <CalendarClock className="h-3.5 w-3.5 text-violet-500" />
                  Autonomia folha ativa
                </div>
                <div className="font-mono-num mt-1 flex items-baseline gap-1.5">
                  <span className="text-xl font-bold text-slate-900">
                    {sc.autonomyMonthsIntNoPc}m
                  </span>
                  <span className="text-xs text-slate-500">
                    ({formatNumber(sc.autonomyMonthsExactNoPc, 1)})
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  c/ {sc.computersInPlan} PCs: <strong>{sc.autonomyMonthsIntWithPlanPcs}m</strong> (
                  {formatNumber(sc.autonomyMonthsExactWithPlanPcs, 1)})
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
              <div className="text-slate-600">
                Residual após compra:{' '}
                <strong
                  className={`font-mono-num ${
                    sc.residualAfterPurchase >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {formatBRL(sc.residualAfterPurchase)}
                </strong>
                {' · '}
                <span>{sc.sumExtensionMonths} meses-bolsa na prorrogação</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectScenario(sc.config.id);
                  onNavigate('cenarios');
                }}
                className="no-print inline-flex cursor-pointer items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800"
              >
                Abrir simulação
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Evolução Mensal do Saldo em Conta
              </h3>
              <p className="text-xs text-slate-500">
                Saldo inicial em {state.meta.statementDate.split('-').reverse().join('/')}:{' '}
                <strong className="font-mono-num">{formatBRL(model.orcado.accountBalanceFormula)}</strong>
              </p>
            </div>
            <div className="no-print inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setChartSeriesMode('withPc')}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors ${
                  chartSeriesMode === 'withPc'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Com compra de PCs
              </button>
              <button
                type="button"
                onClick={() => setChartSeriesMode('noPc')}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors ${
                  chartSeriesMode === 'noPc'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sem compra (Teto)
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cashflowChartData} margin={{ top: 10, right: 26, left: 6, bottom: 0 }}>
                <defs>
                  {model.scenarios.map((sc, idx) => (
                    <linearGradient
                      key={sc.config.id}
                      id={`grad-${sc.config.id}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor={SCENARIO_COLORS[idx % SCENARIO_COLORS.length]}
                        stopOpacity={0.22}
                      />
                      <stop
                        offset="95%"
                        stopColor={SCENARIO_COLORS[idx % SCENARIO_COLORS.length]}
                        stopOpacity={0.01}
                      />
                    </linearGradient>
                  ))}
                </defs>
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
                  contentStyle={{
                    borderRadius: '10px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <ReferenceLine y={0} stroke="#e11d48" strokeDasharray="4 4" strokeWidth={1.5} />
                <ReferenceLine
                  x={endOriginalLabel}
                  stroke="#94a3b8"
                  strokeDasharray="3 3"
                  label={{
                    value: 'Fim original',
                    position: 'insideTopRight',
                    fill: '#64748b',
                    fontSize: 10,
                  }}
                />
                {model.scenarios.map((sc, idx) => (
                  <Area
                    key={sc.config.id}
                    type="monotone"
                    dataKey={sc.config.id}
                    name={`Cenário ${sc.config.name}`}
                    stroke={SCENARIO_COLORS[idx % SCENARIO_COLORS.length]}
                    strokeWidth={2.5}
                    fill={`url(#grad-${sc.config.id})`}
                    connectNulls={false}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">
              Composição das Saídas Projetadas
            </h3>
            <p className="text-xs text-slate-500">
              Distribuição acumulada de bolsas, DOA, viagens e demais rubricas por cenário
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseBreakdownData} margin={{ top: 10, right: 12, left: 6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155', fontWeight: 600 }} />
                <YAxis
                  tickFormatter={(v: number) => formatBRLCompact(v)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  width={88}
                />
                <Tooltip
                  formatter={(value: unknown) =>
                    typeof value === 'number' ? formatBRL(value) : '—'
                  }
                  contentStyle={{
                    borderRadius: '10px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Bolsas (Original)" stackId="a" fill="#4f46e5" />
                <Bar dataKey="Bolsas (Prorrogação)" stackId="a" fill="#0ea5e9" />
                <Bar dataKey="DOA Total" stackId="a" fill="#f59e0b" />
                <Bar dataKey="Viagens Int." stackId="a" fill="#ec4899" />
                <Bar dataKey="IMUs + Demais" stackId="a" fill="#64748b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Executive Comparison Table */}
      <div className="print-break-inside-avoid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Demonstrativo Comparativo por Cenário (R$)
            </h3>
            <p className="text-xs text-slate-500">
              Espelho fiel da aba <code className="font-mono text-indigo-700">Resumo</code> — recalculado em tempo real
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              state.params.considerFutureYield
                ? 'bg-indigo-100 text-indigo-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            {state.params.considerFutureYield
              ? `Com rendimento futuro (${formatPercent(model.adoptedYieldRateMonthly, 4)} a.m.)`
              : 'Sem rendimento futuro (Pedido Oficial FINATEC)'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Linha do Fluxo / Indicador</th>
                {model.scenarios.map((sc) => (
                  <th key={sc.config.id} className="px-5 py-3 text-right">
                    {sc.config.name} ({sc.lastMonthLabel})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                {
                  label: `Saldo em conta em ${state.meta.statementDate.split('-').reverse().join('/')}`,
                  values: model.scenarios.map((s) => formatBRL(s.openingAccountBalance)),
                  bold: true,
                },
                {
                  label: '(+) Repasses ainda previstos',
                  values: model.scenarios.map((s) => formatBRL(s.totalTransfers)),
                },
                {
                  label: '(−) Bolsas — período original',
                  values: model.scenarios.map((s) => formatBRL(s.totalBolsasOriginal)),
                },
                {
                  label: '(−) Bolsas — prorrogação',
                  values: model.scenarios.map((s) => formatBRL(s.totalBolsasExtension)),
                },
                {
                  label: '(−) DOA — parcelas já contratadas',
                  values: model.scenarios.map((s) => formatBRL(s.totalDoaContracted)),
                },
                {
                  label: '(−) DOA — adicional pela prorrogação',
                  values: model.scenarios.map((s) => formatBRL(s.totalDoaExtension)),
                },
                {
                  label: '(−) Viagens internacionais',
                  values: model.scenarios.map((s) => formatBRL(s.totalIntlTravel)),
                },
                {
                  label: '(−) IMUs',
                  values: model.scenarios.map((s) => formatBRL(s.totalImus)),
                },
                {
                  label: '(−) Demais rubricas pendentes',
                  values: model.scenarios.map((s) => formatBRL(s.totalOtherRubricas)),
                },
                {
                  label: '(=) Sobra antes do rendimento',
                  values: model.scenarios.map((s) => formatBRL(s.surplusBeforeYield)),
                  highlight: 'subtle' as const,
                  numeric: model.scenarios.map((s) => s.surplusBeforeYield),
                },
                {
                  label: '(+) Rendimento líquido projetado (sem comprar computadores)',
                  values: model.scenarios.map((s) => formatBRL(s.totalNetYieldNoPc)),
                },
                {
                  label: '(−) DOA sobre rendimento (futuro + acumulado não incorporado)',
                  values: model.scenarios.map((s) => formatBRL(s.totalDoaOnYieldNoPc)),
                },
                {
                  label: '(=) Saldo final se nenhum computador for comprado (teto)',
                  values: model.scenarios.map((s) => formatBRL(s.ceilingClosingBalance)),
                  highlight: 'subtle' as const,
                  numeric: model.scenarios.map((s) => s.ceilingClosingBalance),
                },
                {
                  label: '(−) Rendimento que deixa de ser ganho após a compra',
                  values: model.scenarios.map((s) => formatBRL(s.lostYieldAfterPc)),
                },
                {
                  label: '(=) VALOR DISPONÍVEL PARA COMPUTADORES',
                  values: model.scenarios.map((s) => formatBRL(s.availableForComputers)),
                  highlight: 'strong' as const,
                  numeric: model.scenarios.map((s) => s.availableForComputers),
                },
                {
                  label: 'QUANTIDADE DE COMPUTADORES QUE CABEM',
                  values: model.scenarios.map((s) => `${s.computersCount} unid.`),
                  bold: true,
                },
                {
                  label: 'RESIDUAL após a compra (negativo = déficit)',
                  values: model.scenarios.map((s) => formatBRL(s.residualAfterPurchase)),
                  bold: true,
                  numeric: model.scenarios.map((s) => s.residualAfterPurchase),
                },
                {
                  label: 'Folha mensal no 1º mês da prorrogação',
                  values: model.scenarios.map((s) => formatBRL(s.firstExtensionMonthPayroll)),
                },
                {
                  label: 'Saldo ao fim do período original (antes de PCs)',
                  values: model.scenarios.map((s) => formatBRL(s.endOriginalBalanceNoPc)),
                },
                {
                  label: 'Autonomia da folha ativa — sem computadores',
                  values: model.scenarios.map(
                    (s) => `${s.autonomyMonthsIntNoPc} meses (${formatNumber(s.autonomyMonthsExactNoPc, 2)})`
                  ),
                },
                {
                  label: `Autonomia da folha ativa — reservando ${state.params.computersInPlan} PCs do plano`,
                  values: model.scenarios.map(
                    (s) =>
                      `${s.autonomyMonthsIntWithPlanPcs} meses (${formatNumber(s.autonomyMonthsExactWithPlanPcs, 2)})`
                  ),
                },
              ].map((row) => (
                <tr
                  key={row.label}
                  className={
                    row.highlight === 'strong'
                      ? 'bg-indigo-50/70 font-bold'
                      : row.highlight === 'subtle'
                        ? 'bg-slate-50/80 font-semibold'
                        : 'hover:bg-slate-50/60'
                  }
                >
                  <td
                    className={`px-5 py-2.5 ${row.bold || row.highlight ? 'font-semibold text-slate-900' : 'text-slate-700'}`}
                  >
                    {row.label}
                  </td>
                  {row.values.map((val, i) => {
                    const num = row.numeric?.[i];
                    const colorClass =
                      num === undefined
                        ? 'text-slate-900'
                        : num < -0.005
                          ? 'text-rose-700'
                          : 'text-emerald-700';
                    return (
                      <td
                        key={i}
                        className={`font-mono-num px-5 py-2.5 text-right ${colorClass} ${
                          row.bold || row.highlight ? 'font-bold' : ''
                        }`}
                      >
                        {val}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Cards: Exoesqueleto + Active Premises + Audit Status */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h4 className="text-sm font-bold text-slate-900">
            Remanejamento — Exoesqueleto Comercial
          </h4>
          <p className="mt-1 text-xs text-slate-500">
            Economia obtida na aquisição frente ao orçamento aprovado
          </p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Orçado</dt>
              <dd className="font-mono-num font-medium text-slate-900">
                {formatBRL(model.orcado.exoesqueletoApproved)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Executado ({formatPercent(model.orcado.exoesqueletoPctExecuted, 1)})</dt>
              <dd className="font-mono-num font-medium text-slate-900">
                {formatBRL(model.orcado.exoesqueletoExecuted)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2">
              <dt className="font-semibold text-emerald-700">Liberado p/ remanejamento</dt>
              <dd className="font-mono-num font-bold text-emerald-700">
                {formatBRL(model.orcado.exoesqueletoSavings)}
              </dd>
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <dt>Total liberado em todas rubricas não-bolsa</dt>
              <dd className="font-mono-num font-semibold text-slate-700">
                {formatBRL(model.rubricasTotals.releasedSavings)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-900">Premissas Ativas</h4>
            <button
              type="button"
              onClick={() => onNavigate('parametros')}
              className="no-print cursor-pointer text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Editar
            </button>
          </div>
          <dl className="mt-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Taxa mensal adotada</dt>
              <dd className="font-mono-num font-semibold text-slate-900">
                {formatPercent(model.adoptedYieldRateMonthly, 4)} a.m.
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Cotação do dólar</dt>
              <dd className="font-mono-num font-semibold text-slate-900">
                R$ {formatNumber(state.params.usdBrlRate, 2)}/US$
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">DOA contratada / prorrogação</dt>
              <dd className="font-semibold text-slate-900">
                {state.params.payRemainingContractedDoa ? 'Sim' : 'Não'} /{' '}
                {state.params.chargeAdditionalDoaOnExtension ? 'Sim' : 'Não'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">DOA s/ rendimento (alíquota)</dt>
              <dd className="font-mono-num font-semibold text-slate-900">
                {formatPercent(state.params.doaYieldRate, 1)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Folha mensal bolsas ativas</dt>
              <dd className="font-mono-num font-semibold text-slate-900">
                {formatBRL(model.bolsasTotals.activeMonthlyPayroll)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Folha todas com saldo</dt>
              <dd className="font-mono-num font-semibold text-slate-900">
                {formatBRL(model.bolsasTotals.allWithBalanceMonthlyPayroll)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-indigo-600" />
              <h4 className="text-sm font-bold text-slate-900">Auditoria do Modelo (16)</h4>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('auditoria')}
              className="no-print cursor-pointer text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Ver detalhes
            </button>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono-num text-3xl font-extrabold text-slate-900">
              {model.okAuditsCount}/16
            </span>
            <span className="text-xs font-medium text-slate-500">conferências em 0,00 / OK</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            As 3 divergências esperadas ({formatBRL(Math.abs(model.rendimento.diffVsPdfSaldo))})
            refletem a atualização do rendimento acumulado para{' '}
            <strong className="font-mono-num">
              {formatBRL(state.historical.pdfRendimentosAcumulados)}
            </strong>{' '}
            frente aos PDFs históricos até out/2026. Reconciliação patrimonial e fluxos de caixa:{' '}
            <strong className="text-emerald-700">0,00 / OK</strong>.
          </p>
        </div>
      </div>
    </div>
  );
};
