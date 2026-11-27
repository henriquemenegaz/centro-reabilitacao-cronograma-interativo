import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2, Users } from 'lucide-react';
import type { BolsaItem, ComputedModel, ProjectState } from '../types/model';
import { addMonths, formatBRL, formatMonthShort, formatNumber } from '../utils/format';
import { EditableNumber } from './EditableInput';

interface BolsasViewProps {
  state: ProjectState;
  model: ComputedModel;
  onUpdateBolsa: (id: string, patch: Partial<BolsaItem>) => void;
  onUpdateBolsaExtension: (bolsaId: string, scenarioId: string, months: number) => void;
  onAddBolsa: () => void;
  onDeleteBolsa: (id: string) => void;
  onBulkSetExtension: (scenarioId: string, mode: 'active_full' | 'zero_all') => void;
}

const STATUS_BADGE: Record<string, string> = {
  Ativa: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Inativa (sem pagamento recente)': 'bg-amber-100 text-amber-800 border-amber-200',
  'Vaga / não iniciada': 'bg-slate-100 text-slate-700 border-slate-200',
  'Encerrada (saldo zero)': 'bg-slate-100 text-slate-500 border-slate-200',
  'Encerrada (após dez/2026)': 'bg-violet-100 text-violet-800 border-violet-200',
};

export const BolsasView: React.FC<BolsasViewProps> = ({
  state,
  model,
  onUpdateBolsa,
  onUpdateBolsaExtension,
  onAddBolsa,
  onDeleteBolsa,
  onBulkSetExtension,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const monthOptions = useMemo(() => {
    const arr: Array<{ value: number; label: string }> = [];
    for (let m = 1; m <= model.originalMonthsCount; m++) {
      const ym = addMonths(state.meta.firstProjectionMonth, m - 1);
      arr.push({ value: m, label: `M${m} (${formatMonthShort(ym)})` });
    }
    return arr;
  }, [model.originalMonthsCount, state.meta.firstProjectionMonth]);

  const filtered = useMemo(() => {
    return model.bolsas.filter((b) => {
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'Ativa' && b.status !== 'Ativa') return false;
        if (statusFilter === 'Inativa' && !b.status.startsWith('Inativa')) return false;
        if (statusFilter === 'Vaga' && !b.status.startsWith('Vaga')) return false;
        if (statusFilter === 'Encerrada' && !b.status.startsWith('Encerrada')) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          b.name.toLowerCase().includes(q) ||
          b.modality.toLowerCase().includes(q) ||
          b.note.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [model.bolsas, search, statusFilter]);

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Aprovado (Plano)', value: formatBRL(model.bolsasTotals.approvedTotal) },
          { label: 'Executado até extrato', value: formatBRL(model.bolsasTotals.executed) },
          { label: 'Saldo no Plano', value: formatBRL(model.bolsasTotals.balance) },
          {
            label: 'Projeção Período Original',
            value: formatBRL(model.bolsasTotals.originalProjection),
            accent: 'text-indigo-700',
          },
          {
            label: 'Folha Mensal Ativa',
            value: formatBRL(model.bolsasTotals.activeMonthlyPayroll),
            accent: 'text-emerald-700',
          },
          {
            label: 'Folha c/ Saldo (>0)',
            value: formatBRL(model.bolsasTotals.allWithBalanceMonthlyPayroll),
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs"
          >
            <div className="text-[11px] font-medium text-slate-500">{kpi.label}</div>
            <div
              className={`font-mono-num mt-1 text-base font-bold ${kpi.accent ?? 'text-slate-900'}`}
            >
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar bolsista, modalidade..."
              className="w-56 rounded-lg border border-slate-300 bg-slate-50 py-1.5 pl-8 pr-3 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {[
              { id: 'ALL', label: `Todas (${model.bolsas.length})` },
              { id: 'Ativa', label: 'Ativas' },
              { id: 'Inativa', label: 'Inativas' },
              { id: 'Vaga', label: 'Vagas' },
              { id: 'Encerrada', label: 'Encerradas' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === f.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {state.scenarios.map((sc) => (
            <div key={sc.id} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px]">
              <span className="font-semibold text-slate-600">{sc.name}:</span>
              <button
                type="button"
                onClick={() => onBulkSetExtension(sc.id, 'active_full')}
                className="cursor-pointer rounded px-1.5 py-0.5 font-medium text-indigo-700 hover:bg-indigo-100"
              >
                Ativas={sc.extensionMonths}m
              </button>
              <button
                type="button"
                onClick={() => onBulkSetExtension(sc.id, 'zero_all')}
                className="cursor-pointer rounded px-1.5 py-0.5 font-medium text-rose-700 hover:bg-rose-100"
              >
                Zerar
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={onAddBolsa}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Nova bolsa (remanejamento)
          </button>
        </div>
      </div>

      {/* Main Editable Bolsas Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-3 py-3 text-center">#</th>
                <th className="min-w-[270px] px-3 py-3">Bolsista / Modalidade</th>
                <th className="min-w-[155px] px-3 py-3">Situação</th>
                <th className="px-3 py-3 text-right">Saldo Plano</th>
                <th className="min-w-[125px] px-3 py-3 text-right">Valor Mensal (R$)</th>
                <th className="min-w-[115px] px-3 py-3">Início Orig.</th>
                <th className="min-w-[100px] px-3 py-3 text-right">Meses Orig.</th>
                <th className="px-3 py-3 text-right">Proj. Original</th>
                {state.scenarios.map((sc) => (
                  <th key={sc.id} className="min-w-[95px] px-3 py-3 text-right text-indigo-700">
                    Prorr. {sc.name}
                  </th>
                ))}
                <th className="min-w-[190px] px-3 py-3">Observação</th>
                <th className="px-2 py-3 text-center">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="font-mono-num px-3 py-2.5 text-center text-slate-400">
                    {b.order}
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={b.name}
                      onChange={(e) => onUpdateBolsa(b.id, { name: e.target.value })}
                      className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 font-semibold text-slate-900 hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:outline-none"
                    />
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <input
                        type="text"
                        value={b.modality}
                        onChange={(e) => onUpdateBolsa(b.id, { modality: e.target.value })}
                        className="w-32 rounded border border-transparent bg-transparent px-1 text-[11px] text-slate-500 hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:outline-none"
                      />
                      {b.isReallocation && (
                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                          Remanejamento
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={b.statusOverride ?? '__AUTO__'}
                      onChange={(e) =>
                        onUpdateBolsa(b.id, {
                          statusOverride: e.target.value === '__AUTO__' ? null : e.target.value,
                        })
                      }
                      className={`w-full cursor-pointer rounded-full border px-2 py-1 text-[11px] font-semibold outline-none ${
                        STATUS_BADGE[b.status] ?? 'border-slate-200 bg-slate-100 text-slate-700'
                      }`}
                    >
                      <option value="__AUTO__">
                        {b.statusOverride
                          ? 'Auto (recalcular)'
                          : `Auto: ${b.status.split(' (')[0]}`}
                      </option>
                      <option value="Ativa">Ativa</option>
                      <option value="Inativa (sem pagamento recente)">Inativa</option>
                      <option value="Vaga / não iniciada">Vaga / não iniciada</option>
                      <option value="Encerrada (após dez/2026)">Encerrada (após dez/26)</option>
                      <option value="Encerrada (saldo zero)">Encerrada (saldo zero)</option>
                    </select>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className="font-mono-num font-medium text-slate-800">
                      {formatBRL(b.balance)}
                    </div>
                    <div className="font-mono-num text-[10px] text-slate-400">
                      {formatNumber(b.remainingQuotas, 1)} cotas
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <EditableNumber
                      value={b.currentUnitValue}
                      onChange={(v) => onUpdateBolsa(b.id, { currentUnitValue: v })}
                      step={100}
                      min={0}
                      prefix="R$"
                      className="w-28"
                      ariaLabel={`Valor mensal ${b.name}`}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={b.startMonth}
                      onChange={(e) =>
                        onUpdateBolsa(b.id, { startMonth: Number(e.target.value) })
                      }
                      className="cursor-pointer rounded-md border border-amber-300 bg-amber-50/75 px-1.5 py-1 text-xs font-medium text-blue-700 outline-none focus:border-indigo-500"
                    >
                      {monthOptions.map((mo) => (
                        <option key={mo.value} value={mo.value}>
                          {mo.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <EditableNumber
                      value={b.originalMonths}
                      onChange={(v) => onUpdateBolsa(b.id, { originalMonths: v })}
                      step={0.5}
                      min={0}
                      max={model.originalMonthsCount}
                      decimals={1}
                      className="w-20"
                      ariaLabel={`Meses originais ${b.name}`}
                    />
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right font-semibold text-slate-900">
                    {formatBRL(b.originalProjection)}
                    {Math.abs(b.unusedOriginalBalance) > 0.01 && (
                      <div
                        className={`text-[10px] font-normal ${
                          b.unusedOriginalBalance > 0 ? 'text-emerald-600' : 'text-amber-600'
                        }`}
                      >
                        {b.unusedOriginalBalance > 0 ? 'sobra ' : 'reman. '}
                        {formatBRL(Math.abs(b.unusedOriginalBalance))}
                      </div>
                    )}
                  </td>
                  {state.scenarios.map((sc) => (
                    <td key={sc.id} className="px-3 py-2 text-right">
                      <EditableNumber
                        value={b.extensionMonths[sc.id] ?? 0}
                        onChange={(v) => onUpdateBolsaExtension(b.id, sc.id, v)}
                        step={1}
                        min={0}
                        max={sc.extensionMonths}
                        decimals={1}
                        className="w-20"
                        ariaLabel={`Meses prorrogação ${sc.name} ${b.name}`}
                      />
                    </td>
                  ))}
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={b.note}
                      onChange={(e) => onUpdateBolsa(b.id, { note: e.target.value })}
                      placeholder="Adicionar nota..."
                      className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-[11px] text-slate-600 hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:outline-none"
                    />
                  </td>
                  <td className="px-2 py-2 text-center">
                    <button
                      type="button"
                      onClick={() => onDeleteBolsa(b.id)}
                      title="Remover bolsa"
                      className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-900">
                <td colSpan={3} className="px-3 py-3">
                  <div className="flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-indigo-600" />
                    TOTAL ({model.bolsas.length} bolsas)
                  </div>
                </td>
                <td className="font-mono-num px-3 py-3 text-right">
                  {formatBRL(model.bolsasTotals.balance)}
                </td>
                <td className="font-mono-num px-3 py-3 text-right text-emerald-700">
                  {formatBRL(model.bolsasTotals.activeMonthlyPayroll)}/mês
                </td>
                <td />
                <td className="font-mono-num px-3 py-3 text-right">
                  {formatNumber(
                    model.bolsas.reduce((s, b) => s + b.originalMonths, 0),
                    1
                  )}
                  m
                </td>
                <td className="font-mono-num px-3 py-3 text-right text-indigo-700">
                  {formatBRL(model.bolsasTotals.originalProjection)}
                </td>
                {model.scenarios.map((sc) => (
                  <td key={sc.config.id} className="font-mono-num px-3 py-3 text-right text-indigo-700">
                    <div>{formatNumber(sc.sumExtensionMonths, 1)}m</div>
                    <div className="text-[10px] font-semibold text-slate-600">
                      {formatBRL(sc.totalBolsasExtension)}
                    </div>
                  </td>
                ))}
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
