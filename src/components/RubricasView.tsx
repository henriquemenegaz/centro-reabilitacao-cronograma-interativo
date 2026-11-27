import React, { useMemo, useState } from 'react';
import { Link2, Link2Off, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import type { ComputedModel, RubricaCategory, RubricaItem } from '../types/model';
import { formatBRL } from '../utils/format';
import { EditableNumber } from './EditableInput';

interface RubricasViewProps {
  model: ComputedModel;
  onUpdateRubrica: (id: string, patch: Partial<RubricaItem>) => void;
  onAddRubrica: () => void;
  onDeleteRubrica: (id: string) => void;
}

const CATEGORIES: RubricaCategory[] = [
  'Demais rubricas',
  'IMUs',
  'Viagens internacionais',
  'DOA',
  'Computadores (resultado)',
  'Removida',
];

const CATEGORY_COLORS: Record<RubricaCategory, string> = {
  'Demais rubricas': 'bg-slate-100 text-slate-700 border-slate-200',
  IMUs: 'bg-sky-100 text-sky-800 border-sky-200',
  'Viagens internacionais': 'bg-pink-100 text-pink-800 border-pink-200',
  DOA: 'bg-amber-100 text-amber-800 border-amber-200',
  'Computadores (resultado)': 'bg-indigo-100 text-indigo-800 border-indigo-200',
  Removida: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const RubricasView: React.FC<RubricasViewProps> = ({
  model,
  onUpdateRubrica,
  onAddRubrica,
  onDeleteRubrica,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('ALL');

  const filtered = useMemo(() => {
    return model.rubricas.filter((r) => {
      if (catFilter !== 'ALL' && r.category !== catFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          r.item.toLowerCase().includes(q) ||
          r.rubrica.toLowerCase().includes(q) ||
          r.note.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [model.rubricas, search, catFilter]);

  return (
    <div className="space-y-5">
      {/* Category KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Demais rubricas', value: formatBRL(model.rubricasTotals.demais) },
          { label: 'IMUs', value: formatBRL(model.rubricasTotals.imus), accent: 'text-sky-700' },
          {
            label: 'Viagens Internacionais',
            value: formatBRL(model.rubricasTotals.viagens),
            accent: 'text-pink-700',
          },
          { label: 'DOA Contratada', value: formatBRL(model.rubricasTotals.doa), accent: 'text-amber-700' },
          {
            label: 'Total Não-Bolsa',
            value: formatBRL(model.rubricasTotals.totalSpend),
            accent: 'text-indigo-700',
          },
          {
            label: 'Saldo Liberado (Sobra)',
            value: formatBRL(model.rubricasTotals.releasedSavings),
            accent: 'text-emerald-700',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs"
          >
            <div className="text-[11px] font-medium text-slate-500">{kpi.label}</div>
            <div className={`font-mono-num mt-1 text-base font-bold ${kpi.accent ?? 'text-slate-900'}`}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filter & Add Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar rubrica ou item..."
              className="w-56 rounded-lg border border-slate-300 bg-slate-50 py-1.5 pl-8 pr-3 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setCatFilter('ALL')}
              className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                catFilter === 'ALL'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Todas ({model.rubricas.length})
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCatFilter(c)}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  catFilter === c
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onAddRubrica}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Nova rubrica
        </button>
      </div>

      {/* Rubricas Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="min-w-[260px] px-3 py-3">Item / Rubrica</th>
                <th className="px-3 py-3 text-right">Aprovado</th>
                <th className="px-3 py-3 text-right">Executado</th>
                <th className="px-3 py-3 text-right">Saldo Plano</th>
                <th className="min-w-[155px] px-3 py-3">Categoria no Fluxo</th>
                <th className="min-w-[165px] px-3 py-3 text-right">Valor a Gastar (Projeção)</th>
                <th className="px-3 py-3 text-right">Saldo Pós-Proj.</th>
                <th className="min-w-[190px] px-3 py-3">Observação</th>
                <th className="px-2 py-3 text-center">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => {
                const isLinked = r.linkType !== 'manual';
                return (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        value={r.item}
                        onChange={(e) => onUpdateRubrica(r.id, { item: e.target.value })}
                        className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 font-semibold text-slate-900 hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:outline-none"
                      />
                      <div className="mt-0.5 px-1 text-[11px] text-slate-500">{r.rubrica}</div>
                    </td>
                    <td className="font-mono-num px-3 py-2.5 text-right text-slate-700">
                      {formatBRL(r.approvedTotal)}
                    </td>
                    <td className="font-mono-num px-3 py-2.5 text-right text-slate-700">
                      {formatBRL(r.executed)}
                    </td>
                    <td
                      className={`font-mono-num px-3 py-2.5 text-right font-medium ${
                        r.balance < 0 ? 'text-rose-700' : 'text-slate-900'
                      }`}
                    >
                      {formatBRL(r.balance)}
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        value={r.category}
                        onChange={(e) =>
                          onUpdateRubrica(r.id, { category: e.target.value as RubricaCategory })
                        }
                        className={`w-full cursor-pointer rounded-full border px-2 py-1 text-[11px] font-semibold outline-none ${
                          CATEGORY_COLORS[r.category]
                        }`}
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {isLinked ? (
                          <div className="flex items-center gap-1.5">
                            <span
                              className="font-mono-num rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-sm font-semibold text-slate-700"
                              title="Vinculado automaticamente à aba Parâmetros"
                            >
                              {formatBRL(r.effectiveSpend)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateRubrica(r.id, {
                                  linkType: 'manual',
                                  plannedSpend: r.effectiveSpend,
                                })
                              }
                              title="Desvincular de Parâmetros para editar manualmente"
                              className="cursor-pointer rounded p-1 text-slate-400 hover:bg-amber-50 hover:text-amber-700"
                            >
                              <Link2Off className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <EditableNumber
                              value={r.plannedSpend}
                              onChange={(v) => onUpdateRubrica(r.id, { plannedSpend: v })}
                              step={500}
                              min={0}
                              prefix="R$"
                              className="w-32"
                              ariaLabel={`Valor a gastar ${r.item}`}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateRubrica(r.id, {
                                  plannedSpend: Math.max(0, r.balance),
                                })
                              }
                              title="Usar saldo do plano"
                              className="cursor-pointer rounded p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-700"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                      {isLinked && (
                        <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-indigo-600">
                          <Link2 className="h-2.5 w-2.5" />
                          via Parâmetros
                        </div>
                      )}
                    </td>
                    <td
                      className={`font-mono-num px-3 py-2.5 text-right font-semibold ${
                        r.balanceAfterProjection > 0.005
                          ? 'text-emerald-700'
                          : r.balanceAfterProjection < -0.005
                            ? 'text-rose-700'
                            : 'text-slate-400'
                      }`}
                    >
                      {formatBRL(r.balanceAfterProjection)}
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        value={r.note}
                        onChange={(e) => onUpdateRubrica(r.id, { note: e.target.value })}
                        placeholder="Nota..."
                        className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-[11px] text-slate-600 hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => onDeleteRubrica(r.id)}
                        title="Excluir rubrica"
                        className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-900">
                <td className="px-3 py-3">TOTAL ({model.rubricas.length} itens não-bolsa)</td>
                <td className="font-mono-num px-3 py-3 text-right">
                  {formatBRL(model.rubricas.reduce((s, r) => s + r.approvedTotal, 0))}
                </td>
                <td className="font-mono-num px-3 py-3 text-right">
                  {formatBRL(model.rubricas.reduce((s, r) => s + r.executed, 0))}
                </td>
                <td className="font-mono-num px-3 py-3 text-right">
                  {formatBRL(model.rubricas.reduce((s, r) => s + r.balance, 0))}
                </td>
                <td />
                <td className="font-mono-num px-3 py-3 text-right text-indigo-700">
                  {formatBRL(model.rubricasTotals.totalSpend)}
                </td>
                <td className="font-mono-num px-3 py-3 text-right text-emerald-700">
                  {formatBRL(model.rubricas.reduce((s, r) => s + r.balanceAfterProjection, 0))}
                </td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
