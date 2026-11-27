import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  FolderKanban,
  LayoutDashboard,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';
import { INITIAL_PROJECT_STATE } from './data/seedData';
import { computeModel } from './engine/calculations';
import type {
  BolsaItem,
  ExtratoEntry,
  NotaItem,
  ProjectParams,
  ProjectState,
  RubricaItem,
  ScenarioConfig,
} from './types/model';
import { exportModelToExcel } from './utils/exportExcel';
import { formatBRL } from './utils/format';
import {
  clearSavedState,
  cloneState,
  downloadJsonBackup,
  loadSavedState,
  saveState,
} from './utils/storage';
import { BolsasView } from './components/BolsasView';
import { CenariosView } from './components/CenariosView';
import { HistoricoAuditoriaView } from './components/HistoricoAuditoriaView';
import { ParametrosView } from './components/ParametrosView';
import { ResumoView } from './components/ResumoView';
import { RubricasView } from './components/RubricasView';

type TabId = 'resumo' | 'parametros' | 'bolsas' | 'rubricas' | 'cenarios' | 'auditoria';

export function App() {
  const [state, setState] = useState<ProjectState>(() => loadSavedState());
  const [activeTab, setActiveTab] = useState<TabId>('resumo');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('12m');
  const [historicalUnlocked, setHistoricalUnlocked] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const model = useMemo(() => computeModel(state), [state]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const updateParams = (patch: Partial<ProjectParams>) => {
    setState((prev) => ({ ...prev, params: { ...prev.params, ...patch } }));
  };

  const updateMeta = (patch: Partial<ProjectState['meta']>) => {
    setState((prev) => ({ ...prev, meta: { ...prev.meta, ...patch } }));
  };

  const updateBolsa = (id: string, patch: Partial<BolsaItem>) => {
    setState((prev) => ({
      ...prev,
      bolsas: prev.bolsas.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  };

  const updateBolsaExtension = (bolsaId: string, scenarioId: string, months: number) => {
    setState((prev) => ({
      ...prev,
      bolsas: prev.bolsas.map((b) =>
        b.id === bolsaId
          ? { ...b, extensionMonths: { ...b.extensionMonths, [scenarioId]: months } }
          : b
      ),
    }));
  };

  const addBolsa = () => {
    setState((prev) => {
      const nextOrder = prev.bolsas.reduce((m, b) => Math.max(m, b.order), 0) + 1;
      const extMap: Record<string, number> = {};
      for (const sc of prev.scenarios) {
        extMap[sc.id] = sc.extensionMonths;
      }
      const newBolsa: BolsaItem = {
        id: `bolsa-${Date.now()}`,
        order: nextOrder,
        name: `Novo Bolsista #${nextOrder}`,
        modality: 'Mestrando',
        pdfNote: 'Remanejamento',
        approvedQty: 0,
        planUnitValue: 2100,
        approvedTotal: 0,
        executed: 0,
        extractName: '',
        statusOverride: 'Ativa',
        currentUnitValue: 2100,
        startMonth: 1,
        originalMonths: 6,
        extensionMonths: extMap,
        note: 'Criada no app via remanejamento.',
        isReallocation: true,
      };
      return { ...prev, bolsas: [...prev.bolsas, newBolsa] };
    });
    showToast('Nova bolsa adicionada (custeada por remanejamento).');
  };

  const deleteBolsa = (id: string) => {
    setState((prev) => ({
      ...prev,
      bolsas: prev.bolsas.filter((b) => b.id !== id),
    }));
    showToast('Bolsa removida da projeção.');
  };

  const bulkSetExtension = (scenarioId: string, mode: 'active_full' | 'zero_all') => {
    setState((prev) => {
      const scCfg = prev.scenarios.find((s) => s.id === scenarioId);
      const target = scCfg?.extensionMonths ?? 12;
      const activeSet = new Set(model.bolsas.filter((b) => b.status === 'Ativa').map((b) => b.id));
      return {
        ...prev,
        bolsas: prev.bolsas.map((b) => ({
          ...b,
          extensionMonths: {
            ...b.extensionMonths,
            [scenarioId]: mode === 'zero_all' ? 0 : activeSet.has(b.id) ? target : 0,
          },
        })),
      };
    });
    showToast(
      mode === 'zero_all'
        ? 'Prorrogação zerada para todas as bolsas.'
        : 'Bolsas ativas preenchidas com a duração integral do cenário.'
    );
  };

  const updateRubrica = (id: string, patch: Partial<RubricaItem>) => {
    setState((prev) => ({
      ...prev,
      rubricas: prev.rubricas.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const addRubrica = () => {
    setState((prev) => ({
      ...prev,
      rubricas: [
        ...prev.rubricas,
        {
          id: `rub-${Date.now()}`,
          rubrica: 'Material de Consumo',
          item: 'Novo item de despesa',
          grouping: 'Principal',
          pdfNote: '',
          approvedQty: 1,
          unitValue: 0,
          approvedTotal: 0,
          executed: 0,
          pdfBalance: 0,
          category: 'Demais rubricas',
          linkType: 'manual',
          plannedSpend: 5000,
          note: 'Adicionado no app.',
        },
      ],
    }));
    showToast('Nova rubrica adicionada.');
  };

  const deleteRubrica = (id: string) => {
    setState((prev) => ({
      ...prev,
      rubricas: prev.rubricas.filter((r) => r.id !== id),
    }));
    showToast('Rubrica removida.');
  };

  const updateScenarioConfig = (scenarioId: string, patch: Partial<ScenarioConfig>) => {
    setState((prev) => ({
      ...prev,
      scenarios: prev.scenarios.map((s) => (s.id === scenarioId ? { ...s, ...patch } : s)),
    }));
  };

  const addCustomScenario = () => {
    const newId = `custom-${Date.now().toString().slice(-4)}`;
    const defaultMonths = 6;
    setState((prev) => {
      const activeSet = new Set(model.bolsas.filter((b) => b.status === 'Ativa').map((b) => b.id));
      return {
        ...prev,
        scenarios: [
          ...prev.scenarios,
          { id: newId, name: `+${defaultMonths} meses`, extensionMonths: defaultMonths },
        ],
        bolsas: prev.bolsas.map((b) => ({
          ...b,
          extensionMonths: {
            ...b.extensionMonths,
            [newId]: activeSet.has(b.id) ? defaultMonths : 0,
          },
        })),
      };
    });
    setSelectedScenarioId(newId);
    showToast('Cenário livre criado (+6 meses — edite a duração como quiser).');
  };

  const deleteScenario = (scenarioId: string) => {
    setState((prev) => {
      const next = prev.scenarios.filter((s) => s.id !== scenarioId);
      if (selectedScenarioId === scenarioId && next[0]) {
        setSelectedScenarioId(next[0].id);
      }
      return { ...prev, scenarios: next };
    });
  };

  const updateHistorical = (patch: Partial<ProjectState['historical']>) => {
    setState((prev) => ({
      ...prev,
      historical: { ...prev.historical, ...patch },
    }));
  };

  const updateExtratoRow = (id: string, patch: Partial<ExtratoEntry>) => {
    setState((prev) => ({
      ...prev,
      historical: {
        ...prev.historical,
        extrato: prev.historical.extrato.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      },
    }));
  };

  const addExtratoRow = () => {
    setState((prev) => ({
      ...prev,
      historical: {
        ...prev.historical,
        extrato: [
          ...prev.historical.extrato,
          {
            id: `ext-${Date.now()}`,
            rowNum: prev.historical.extrato.length + 2,
            rubrica: 'Material de Consumo',
            dataLan: prev.meta.statementDate,
            dataPag: prev.meta.statementDate,
            docNum: 'MANUAL',
            tipo: 'Pagamento de Pessoa Jurídica',
            historico: 'Lançamento manual adicionado no app',
            debito: 0,
            credito: 0,
            pdfBalance: 0,
            beneficiario: '',
            mesRef: null,
          },
        ],
      },
    }));
  };

  const deleteExtratoRow = (id: string) => {
    setState((prev) => ({
      ...prev,
      historical: {
        ...prev.historical,
        extrato: prev.historical.extrato.filter((e) => e.id !== id),
      },
    }));
  };

  const updateNota = (id: string, patch: Partial<NotaItem>) => {
    setState((prev) => ({
      ...prev,
      notas: prev.notas.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    }));
  };

  const addNota = () => {
    setState((prev) => ({
      ...prev,
      notas: [
        ...prev.notas,
        {
          id: `nota-${Date.now()}`,
          section: 'DIVERGÊNCIAS E PREMISSAS',
          title: 'Nova anotação',
          content: '',
        },
      ],
    }));
  };

  const deleteNota = (id: string) => {
    setState((prev) => ({
      ...prev,
      notas: prev.notas.filter((n) => n.id !== id),
    }));
  };

  const handleReset = () => {
    if (
      !window.confirm(
        'Restaurar todos os valores para o estado original importado da planilha Google Sheets?'
      )
    ) {
      return;
    }
    clearSavedState();
    setState(cloneState(INITIAL_PROJECT_STATE));
    setSelectedScenarioId('12m');
    showToast('Dados restaurados para o estado original da planilha.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ProjectState;
        if (!parsed.params || !Array.isArray(parsed.bolsas)) {
          throw new Error('Formato inválido');
        }
        setState(parsed);
        showToast('Backup JSON importado com sucesso!');
      } catch {
        showToast('Erro ao importar JSON: arquivo incompatível.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const navTabs: Array<{ id: TabId; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'resumo', label: 'Resumo Executivo', icon: LayoutDashboard },
    { id: 'parametros', label: 'Parâmetros', icon: Sliders },
    { id: 'bolsas', label: `Bolsas (${state.bolsas.length})`, icon: Users },
    { id: 'rubricas', label: `Rubricas (${state.rubricas.length})`, icon: FolderKanban },
    { id: 'cenarios', label: 'Cenários (+12m / +18m)', icon: BarChart3 },
    { id: 'auditoria', label: 'Base & Auditoria', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Brand & Project Identity */}
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                    {state.meta.title}
                  </h1>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                    {state.meta.agreement}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {state.meta.subtitle} · Saldo inicial:{' '}
                  <strong className="font-mono-num text-slate-800">
                    {formatBRL(model.orcado.accountBalanceFormula)}
                  </strong>
                </p>
              </div>
            </div>

            {/* 1-Click Mode Toggle + Utility Buttons */}
            <div className="no-print flex flex-wrap items-center gap-2">
              <div
                className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs"
                title="Alterna Parametros!B24 entre Planejamento Pessoal (com rendimento futuro) e Pedido Oficial FINATEC (sem rendimento futuro)"
              >
                <button
                  type="button"
                  onClick={() => updateParams({ considerFutureYield: false })}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 font-bold transition-all ${
                    !state.params.considerFutureYield
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pedido FINATEC (Sem Rend.)
                </button>
                <button
                  type="button"
                  onClick={() => updateParams({ considerFutureYield: true })}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 font-bold transition-all ${
                    state.params.considerFutureYield
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Planejamento Pessoal (Com Rend.)
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    exportModelToExcel(state, model);
                    showToast('Planilha Excel (.xlsx) exportada!');
                  }}
                  title="Exportar para Excel (.xlsx)"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">.xlsx</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadJsonBackup(state);
                    showToast('Backup JSON baixado!');
                  }}
                  title="Exportar backup JSON"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Importar backup JSON"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => window.print()}
                  title="Imprimir / Salvar PDF"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  title="Restaurar estado original da planilha"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Main Navigation Tabs */}
          <nav className="no-print -mb-3 mt-3 flex gap-1 overflow-x-auto pb-0">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'border-indigo-600 text-indigo-700'
                      : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === 'resumo' && (
          <ResumoView
            state={state}
            model={model}
            onNavigate={(t) => setActiveTab(t as TabId)}
            onSelectScenario={(id) => setSelectedScenarioId(id)}
          />
        )}

        {activeTab === 'parametros' && (
          <ParametrosView
            state={state}
            model={model}
            historicalUnlocked={historicalUnlocked}
            onToggleHistoricalUnlock={() => setHistoricalUnlocked((u) => !u)}
            onUpdateParams={updateParams}
            onUpdateMeta={updateMeta}
          />
        )}

        {activeTab === 'bolsas' && (
          <BolsasView
            state={state}
            model={model}
            onUpdateBolsa={updateBolsa}
            onUpdateBolsaExtension={updateBolsaExtension}
            onAddBolsa={addBolsa}
            onDeleteBolsa={deleteBolsa}
            onBulkSetExtension={bulkSetExtension}
          />
        )}

        {activeTab === 'rubricas' && (
          <RubricasView
            model={model}
            onUpdateRubrica={updateRubrica}
            onAddRubrica={addRubrica}
            onDeleteRubrica={deleteRubrica}
          />
        )}

        {activeTab === 'cenarios' && (
          <CenariosView
            state={state}
            model={model}
            selectedScenarioId={selectedScenarioId}
            onSelectScenario={setSelectedScenarioId}
            onUpdateBolsaExtension={updateBolsaExtension}
            onBulkSetExtension={bulkSetExtension}
            onUpdateScenarioConfig={updateScenarioConfig}
            onAddCustomScenario={addCustomScenario}
            onDeleteScenario={deleteScenario}
          />
        )}

        {activeTab === 'auditoria' && (
          <HistoricoAuditoriaView
            state={state}
            model={model}
            historicalUnlocked={historicalUnlocked}
            onToggleHistoricalUnlock={() => setHistoricalUnlocked((u) => !u)}
            onUpdateHistorical={updateHistorical}
            onUpdateExtratoRow={updateExtratoRow}
            onAddExtratoRow={addExtratoRow}
            onDeleteExtratoRow={deleteExtratoRow}
            onUpdateNota={updateNota}
            onAddNota={addNota}
            onDeleteNota={deleteNota}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-400">
        Alterações salvas automaticamente no navegador · Baseado na planilha{' '}
        <strong className="text-slate-600">projecao-fapdf</strong> (Projeto 8072 FAPDF/FINATEC/TOA nº 382/2025)
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
