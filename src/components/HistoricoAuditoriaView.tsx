import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Unlock,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ComputedModel, ExtratoEntry, NotaItem, ProjectState } from '../types/model';
import { formatBRL, formatDateBR, formatPercent } from '../utils/format';
import { EditableNumber } from './EditableInput';

interface HistoricoAuditoriaViewProps {
  state: ProjectState;
  model: ComputedModel;
  historicalUnlocked: boolean;
  onToggleHistoricalUnlock: () => void;
  onUpdateHistorical: (patch: Partial<ProjectState['historical']>) => void;
  onUpdateExtratoRow: (id: string, patch: Partial<ExtratoEntry>) => void;
  onAddExtratoRow: () => void;
  onDeleteExtratoRow: (id: string) => void;
  onUpdateNota: (id: string, patch: Partial<NotaItem>) => void;
  onAddNota: () => void;
  onDeleteNota: (id: string) => void;
}

type SubTab = 'auditoria' | 'orcado' | 'rendimento' | 'extrato' | 'notas';

export const HistoricoAuditoriaView: React.FC<HistoricoAuditoriaViewProps> = ({
  state,
  model,
  historicalUnlocked,
  onToggleHistoricalUnlock,
  onUpdateHistorical,
  onUpdateExtratoRow,
  onAddExtratoRow,
  onDeleteExtratoRow,
  onUpdateNota,
  onAddNota,
  onDeleteNota,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('auditoria');
  const [extSearch, setExtSearch] = useState('');
  const [extRubricaFilter, setExtRubricaFilter] = useState('ALL');
  const [extCashOnly, setExtCashOnly] = useState(false);

  const rubricaOptions = useMemo(() => {
    const s = new Set(model.extratoRows.map((r) => r.rubrica));
    return Array.from(s);
  }, [model.extratoRows]);

  const filteredExtrato = useMemo(() => {
    return model.extratoRows.filter((r) => {
      if (extCashOnly && !r.movesCash) return false;
      if (extRubricaFilter !== 'ALL' && r.rubrica !== extRubricaFilter) return false;
      if (extSearch.trim()) {
        const q = extSearch.toLowerCase();
        return (
          r.historico.toLowerCase().includes(q) ||
          r.beneficiario.toLowerCase().includes(q) ||
          r.docNum.toLowerCase().includes(q) ||
          r.tipo.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [model.extratoRows, extSearch, extRubricaFilter, extCashOnly]);

  const rendChartData = model.rendimento.rows.map((r) => ({
    competence: r.competence,
    liquido: Math.round(r.netYield),
    taxaMensalPct: Number((r.monthlyNetRateEq * 100).toFixed(4)),
  }));

  return (
    <div className="space-y-5">
      {/* Safety Unlock Banner + Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex flex-wrap gap-1.5">
          {[
            {
              id: 'auditoria' as const,
              label: `16 Auditorias (${model.okAuditsCount}/16)`,
              icon: ShieldCheck,
            },
            { id: 'orcado' as const, label: 'Orçado × Executado', icon: FileSpreadsheet },
            { id: 'rendimento' as const, label: 'Rendimento Histórico', icon: TrendingUp },
            {
              id: 'extrato' as const,
              label: `Extrato (${model.extratoRows.length})`,
              icon: FileSpreadsheet,
            },
            { id: 'notas' as const, label: `Notas (${state.notas.length})`, icon: BookOpen },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  subTab === t.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleHistoricalUnlock}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
            historicalUnlocked
              ? 'border-amber-400 bg-amber-100 text-amber-900'
              : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          {historicalUnlocked ? (
            <>
              <Unlock className="h-3.5 w-3.5" />
              Edição da base histórica DESBLOQUEADA
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5" />
              Desbloquear edição da base histórica
            </>
          )}
        </button>
      </div>

      {/* SUBTAB 1: 16 AUDITS */}
      {subTab === 'auditoria' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-5 py-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                16 Conferências Automáticas de Integridade (aba Resumo)
              </h3>
              <p className="text-xs text-slate-500">
                Todas as regras de fechamento do extrato, plano de trabalho, bolsas, viagens e fluxos de caixa verificadas em tempo real.
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                model.allAuditsOk
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {model.okAuditsCount} de 16 OK
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {model.audits.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50/60"
              >
                <div className="flex items-start gap-3">
                  <span className="font-mono-num mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                    {a.id}
                  </span>
                  <div>
                    <div className="text-sm font-medium text-slate-900">{a.label}</div>
                    {a.status === 'VERIFICAR' && a.intentionalNote && (
                      <div className="mt-0.5 text-xs text-amber-700">{a.intentionalNote}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-sm font-semibold text-slate-800">
                    {formatBRL(a.value)}
                  </span>
                  <span
                    className={`inline-flex min-w-[92px] items-center justify-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                      a.status === 'OK'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {a.status === 'OK' ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> OK
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5" /> VERIFICAR
                      </>
                    )}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 2: ORCADO X EXECUTADO */}
      {subTab === 'orcado' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">
                Receitas & Rendimentos Acumulados (Base de Caixa)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                {historicalUnlocked
                  ? 'Edição desbloqueada: alterar estes valores recalcula imediatamente o saldo inicial de todos os cenários.'
                  : 'Clique em "Desbloquear edição da base histórica" acima caso precise atualizar o rendimento acumulado (C8) ou receitas.'}
              </p>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-700">Receitas FAPDF (parcela única)</span>
                  <EditableNumber
                    value={state.historical.pdfReceitas}
                    onChange={(v) => onUpdateHistorical({ pdfReceitas: v })}
                    disabled={!historicalUnlocked}
                    step={1000}
                    prefix="R$"
                    className="w-44"
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-slate-900">
                      Rendimentos acumulados atualizados (C8)
                    </div>
                    <div className="text-xs text-slate-500">
                      Extrato até out/2026: {formatBRL(model.orcado.rendimentosExtrato)}
                    </div>
                  </div>
                  <EditableNumber
                    value={state.historical.pdfRendimentosAcumulados}
                    onChange={(v) => onUpdateHistorical({ pdfRendimentosAcumulados: v })}
                    disabled={!historicalUnlocked}
                    step={1000}
                    prefix="R$"
                    className="w-44"
                  />
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 font-semibold">
                  <span>Total de receitas + rendimentos</span>
                  <span className="font-mono-num">{formatBRL(model.orcado.totalReceitasFormula)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-700">
                  <span>(−) Total executado até extrato</span>
                  <span className="font-mono-num">
                    {formatBRL(model.orcado.totalDespesasExecutedPdf)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-indigo-50 px-3.5 py-2.5 font-bold text-indigo-900">
                  <span>(=) Saldo inicial da projeção (C22)</span>
                  <span className="font-mono-num text-base">
                    {formatBRL(model.orcado.accountBalanceFormula)}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">
                Reconciliação Patrimonial (C84–C88)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Prova contábil de que o saldo em conta fecha exatamente com os saldos do Plano de Trabalho.
              </p>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-600">Soma dos saldos dos itens do Plano</dt>
                  <dd className="font-mono-num font-medium">
                    {formatBRL(model.orcado.planGrandTotalBalance)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-600">(+) Receita não alocada em itens do plano</dt>
                  <dd className="font-mono-num font-medium">
                    {formatBRL(model.orcado.unallocatedRevenue)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-600">(+) Rendimento acumulado não incorporado (C86)</dt>
                  <dd className="font-mono-num font-semibold text-indigo-700">
                    {formatBRL(model.orcado.unincorporatedYield)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2.5 font-bold text-slate-900">
                  <dt>(=) Saldo em conta explicado</dt>
                  <dd className="font-mono-num">{formatBRL(model.orcado.explainedBalance)}</dd>
                </div>
                <div className="flex justify-between rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800">
                  <dt>Diferença patrimonial (deve ser R$ 0,00)</dt>
                  <dd className="font-mono-num">{formatBRL(model.orcado.reconciliationDiff)}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-3">
              <h3 className="text-sm font-bold text-slate-900">
                Por Rubrica — PDF Saldo × Extrato × Plano de Trabalho
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                    <th className="px-4 py-2.5">Rubrica</th>
                    <th className="px-4 py-2.5 text-right">Aprovado (Saldo)</th>
                    <th className="px-4 py-2.5 text-right">Executado (Saldo)</th>
                    <th className="px-4 py-2.5 text-right">Remanescente</th>
                    <th className="px-4 py-2.5 text-right">Executado (Extrato)</th>
                    <th className="px-4 py-2.5 text-right">Aprovado (Plano)</th>
                    <th className="px-4 py-2.5 text-right">Dif. Saldo−Ext.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {model.orcado.rubricaRows.map((r) => (
                    <tr key={r.rubrica} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-medium text-slate-900">{r.rubrica}</td>
                      <td className="font-mono-num px-4 py-2.5 text-right">
                        {formatBRL(r.approvedPdf)}
                      </td>
                      <td className="font-mono-num px-4 py-2.5 text-right">
                        {formatBRL(r.executedPdf)}
                      </td>
                      <td
                        className={`font-mono-num px-4 py-2.5 text-right font-semibold ${
                          r.remainingFormula < 0 ? 'text-rose-700' : 'text-slate-900'
                        }`}
                      >
                        {formatBRL(r.remainingFormula)}
                      </td>
                      <td className="font-mono-num px-4 py-2.5 text-right text-slate-700">
                        {formatBRL(r.executedExtrato)}
                      </td>
                      <td className="font-mono-num px-4 py-2.5 text-right text-slate-700">
                        {formatBRL(r.approvedPlanPrincipal)}
                      </td>
                      <td className="font-mono-num px-4 py-2.5 text-right text-emerald-700">
                        {formatBRL(r.diffSaldoExtrato)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: RENDIMENTO HISTORICO */}
      {subTab === 'rendimento' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-semibold text-slate-500">
                Cálculo A — Período completo (com IOF)
              </div>
              <div className="font-mono-num mt-1 text-2xl font-extrabold text-indigo-700">
                {formatPercent(model.rendimento.monthlyNetRateFull, 4)} a.m.
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Anual eq.: {formatPercent(model.rendimento.annualNetRateFull, 2)} ·{' '}
                {model.rendimento.totalDays} dias
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-semibold text-slate-500">
                Cálculo B — Sem IOF (abr–out/2026)
              </div>
              <div className="font-mono-num mt-1 text-2xl font-extrabold text-emerald-700">
                {formatPercent(model.rendimento.monthlyNetRateNoIof, 4)} a.m.
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Rendimento líquido s/ IOF: {formatBRL(model.rendimento.netNoIof)}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-semibold text-slate-500">
                Rendimento Líquido no Extrato (fev–out)
              </div>
              <div className="font-mono-num mt-1 text-2xl font-extrabold text-slate-900">
                {formatBRL(model.rendimento.totalNet)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Bruto {formatBRL(model.rendimento.totalGross)} · IRRF{' '}
                {formatBRL(model.rendimento.totalIrrf)} · IOF {formatBRL(model.rendimento.totalIof)}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-sm font-bold text-slate-900">
              Rendimento Líquido (R$) e Taxa Mensal Equivalente (%) por Competência
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={rendChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="competence" tick={{ fontSize: 11 }} />
                  <YAxis
                    yAxisId="left"
                    tickFormatter={(v: number) => `R$ ${(v / 1000).toFixed(0)}k`}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tickFormatter={(v: number) => `${v}%`}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    yAxisId="left"
                    dataKey="liquido"
                    name="Rendimento Líquido (R$)"
                    fill="#6366f1"
                    radius={[4, 4, 0, 0]}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="taxaMensalPct"
                    name="Taxa Mensal Eq. (%)"
                    stroke="#10b981"
                    strokeWidth={2.5}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                    <th className="px-3 py-2.5">Comp.</th>
                    <th className="px-3 py-2.5">Período</th>
                    <th className="px-3 py-2.5 text-right">Dias</th>
                    <th className="px-3 py-2.5 text-right">Bruto</th>
                    <th className="px-3 py-2.5 text-right">IRRF</th>
                    <th className="px-3 py-2.5 text-right">IOF</th>
                    <th className="px-3 py-2.5 text-right">Líquido</th>
                    <th className="px-3 py-2.5 text-right">Saldo Médio Diário</th>
                    <th className="px-3 py-2.5 text-right">Taxa Mensal Eq.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {model.rendimento.rows.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="font-mono-num px-3 py-2 font-bold text-slate-900">
                        {r.competence}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-slate-600">
                        {formatDateBR(r.startDate)} – {formatDateBR(r.endDate)}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-right">{r.days}</td>
                      <td className="font-mono-num px-3 py-2 text-right">{formatBRL(r.grossYield)}</td>
                      <td className="font-mono-num px-3 py-2 text-right text-rose-700">
                        {formatBRL(r.irrf)}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-right text-rose-700">
                        {r.iof !== 0 ? formatBRL(r.iof) : '—'}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-right font-semibold text-emerald-700">
                        {formatBRL(r.netYield)}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-right text-slate-700">
                        {formatBRL(r.avgDailyBalance)}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-right font-semibold text-indigo-700">
                        {formatPercent(r.monthlyNetRateEq, 4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: EXTRATO */}
      {subTab === 'extrato' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={extSearch}
                  onChange={(e) => setExtSearch(e.target.value)}
                  placeholder="Buscar histórico, beneficiário, doc..."
                  className="w-64 rounded-lg border border-slate-300 bg-slate-50 py-1.5 pl-8 pr-3 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>
              <select
                value={extRubricaFilter}
                onChange={(e) => setExtRubricaFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
              >
                <option value="ALL">Todas as rubricas</option>
                {rubricaOptions.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={extCashOnly}
                  onChange={(e) => setExtCashOnly(e.target.checked)}
                />
                Apenas movimentam caixa
              </label>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">
                Exibindo <strong>{filteredExtrato.length}</strong> de {model.extratoRows.length}
              </span>
              {historicalUnlocked && (
                <button
                  type="button"
                  onClick={onAddExtratoRow}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Novo lançamento
                </button>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="max-h-[540px] overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 z-10 bg-slate-50">
                  <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                    <th className="px-3 py-2.5">Data Pag.</th>
                    <th className="px-3 py-2.5">Rubrica</th>
                    <th className="px-3 py-2.5">Tipo</th>
                    <th className="min-w-[260px] px-3 py-2.5">Histórico</th>
                    <th className="px-3 py-2.5 text-center">Caixa?</th>
                    <th className="px-3 py-2.5 text-right">Débito</th>
                    <th className="px-3 py-2.5 text-right">Crédito</th>
                    {historicalUnlocked && <th className="px-2 py-2.5 text-center">Ação</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredExtrato.map((row) => (
                    <tr key={row.id} className={row.movesCash ? 'hover:bg-slate-50/70' : 'bg-slate-50/50 text-slate-400'}>
                      <td className="font-mono-num whitespace-nowrap px-3 py-2">
                        {historicalUnlocked ? (
                          <input
                            type="date"
                            value={row.dataPag}
                            onChange={(e) => onUpdateExtratoRow(row.id, { dataPag: e.target.value })}
                            className="rounded border border-amber-300 bg-amber-50 px-1 py-0.5 text-xs text-blue-700"
                          />
                        ) : (
                          formatDateBR(row.dataPag)
                        )}
                      </td>
                      <td className="px-3 py-2 font-medium">{row.rubrica}</td>
                      <td className="px-3 py-2">{row.tipo}</td>
                      <td className="px-3 py-2">
                        {historicalUnlocked ? (
                          <input
                            type="text"
                            value={row.historico}
                            onChange={(e) => onUpdateExtratoRow(row.id, { historico: e.target.value })}
                            className="w-full rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs text-slate-800"
                          />
                        ) : (
                          row.historico
                        )}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            row.movesCash
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {row.movesCash ? 'Sim' : 'Não'}
                        </span>
                      </td>
                      <td className="font-mono-num whitespace-nowrap px-3 py-2 text-right text-rose-700">
                        {historicalUnlocked ? (
                          <EditableNumber
                            value={row.debito}
                            onChange={(v) => onUpdateExtratoRow(row.id, { debito: v })}
                            step={100}
                            className="w-28"
                          />
                        ) : row.debito !== 0 ? (
                          formatBRL(row.debito)
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="font-mono-num whitespace-nowrap px-3 py-2 text-right text-emerald-700">
                        {historicalUnlocked ? (
                          <EditableNumber
                            value={row.credito}
                            onChange={(v) => onUpdateExtratoRow(row.id, { credito: v })}
                            step={100}
                            className="w-28"
                          />
                        ) : row.credito !== 0 ? (
                          formatBRL(row.credito)
                        ) : (
                          '—'
                        )}
                      </td>
                      {historicalUnlocked && (
                        <td className="px-2 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => onDeleteExtratoRow(row.id)}
                            className="cursor-pointer rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 5: NOTAS */}
      {subTab === 'notas' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Notas Metodológicas, Premissas e Pendências
              </h3>
              <p className="text-xs text-slate-500">
                Todas as anotações importadas da aba <code className="font-mono">Notas</code> (editáveis).
              </p>
            </div>
            <button
              type="button"
              onClick={onAddNota}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar nota
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {state.notas.map((n) => (
              <div
                key={n.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <input
                    type="text"
                    value={n.title}
                    onChange={(e) => onUpdateNota(n.id, { title: e.target.value })}
                    className="w-full rounded border border-transparent bg-transparent text-sm font-bold text-slate-900 hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:px-1.5 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => onDeleteNota(n.id)}
                    className="cursor-pointer rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Excluir nota"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  value={n.content}
                  onChange={(e) => onUpdateNota(n.id, { content: e.target.value })}
                  rows={4}
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50/70 p-2 text-xs leading-relaxed text-slate-700 focus:border-indigo-400 focus:bg-white focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
