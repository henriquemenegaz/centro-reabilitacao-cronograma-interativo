export type YieldRateMode = 'full' | 'no_iof' | 'custom';

export type RubricaCategory =
  | 'Demais rubricas'
  | 'IMUs'
  | 'Viagens internacionais'
  | 'DOA'
  | 'Computadores (resultado)'
  | 'Removida';

export type RubricaLinkType =
  | 'manual'
  | 'intl_tickets'
  | 'intl_per_diem'
  | 'doa_remaining'
  | 'doa_yield'
  | 'computers_result';

export interface FutureTransfer {
  id: string;
  month: string; // YYYY-MM
  amount: number;
  description: string;
}

export interface ProjectMeta {
  title: string;
  subtitle: string;
  agreement: string;
  baseDate: string; // YYYY-MM-DD
  statementDate: string; // YYYY-MM-DD
  firstProjectionMonth: string; // YYYY-MM
  lastOriginalMonth: string; // YYYY-MM
}

export interface ProjectParams {
  futureTransfers: FutureTransfer[];
  yieldRateMode: YieldRateMode;
  customYieldRateMonthly: number; // decimal e.g. 0.004058472912
  considerFutureYield: boolean; // Parametros!B24 ("Sim" / "Não")

  doaTotalInstallments: number; // 18
  doaNextInstallmentMonth: number; // 2 = dez/2026
  payRemainingContractedDoa: boolean; // Parametros!B33
  chargeAdditionalDoaOnExtension: boolean; // Parametros!B34
  additionalDoaMonthly: number; // Parametros!B35
  doaOnFutureYield: boolean; // Parametros!B36
  doaOnAccumulatedYield: boolean; // Parametros!B37
  doaYieldRate: number; // Parametros!B39 (0.15)

  intlTicketsTotal: number; // 4
  intlTicketUnitPrice: number; // 10000
  intlTicketsPlanned: number; // 2
  intlPerDiemTotal: number; // 28
  intlPerDiemUsd: number; // 370
  usdBrlRate: number; // 6.0
  intlPerDiemAlreadyPaid: number; // 17

  nonScholarshipSpreadMonths: number; // Parametros!B62 (8)
  computerUnitPrice: number; // Parametros!B63 (15000)
  computersInPlan: number; // Parametros!B64 (4)
  computerPurchaseMonth: number; // Parametros!B65 (8; 99 = last month)
}

export interface BolsaItem {
  id: string;
  order: number;
  name: string;
  modality: string;
  pdfNote: string;
  approvedQty: number;
  planUnitValue: number;
  approvedTotal: number;
  executed: number;
  extractName: string;
  statusOverride: string | null;
  currentUnitValue: number;
  startMonth: number; // 1 = nov/2026, 3 = jan/2027, etc.
  originalMonths: number;
  extensionMonths: Record<string, number>;
  note: string;
  isReallocation?: boolean;
}

export interface RubricaItem {
  id: string;
  rubrica: string;
  item: string;
  grouping: 'Principal' | 'Uso de rendimentos';
  pdfNote: string;
  approvedQty: number;
  unitValue: number;
  approvedTotal: number;
  executed: number;
  pdfBalance: number;
  category: RubricaCategory;
  linkType: RubricaLinkType;
  plannedSpend: number;
  note: string;
}

export interface ScenarioConfig {
  id: string;
  name: string;
  extensionMonths: number;
}

export interface ExtratoEntry {
  id: string;
  rowNum: number;
  rubrica: string;
  dataLan: string; // YYYY-MM-DD
  dataPag: string; // YYYY-MM-DD
  docNum: string;
  tipo: string;
  historico: string;
  debito: number; // negative or 0
  credito: number; // positive or 0
  pdfBalance: number;
  beneficiario: string;
  mesRef: string | null; // YYYY-MM-DD or null
}

export interface RendimentoPeriod {
  id: string;
  competence: string; // e.g. '02/2026'
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

export interface PdfRubricaRow {
  rubrica: string;
  approved: number;
  executed: number;
  remaining: number;
}

export interface HistoricalData {
  pdfReceitas: number;
  pdfRendimentosAcumulados: number; // Orcado_x_Executado!C8 (136000)
  pdfSaldoConvenio: number; // 1528758.07
  pdfExtratoTotalDebito: number; // -2960444.20
  pdfExtratoTotalCredito: number; // 4489202.27
  pdfExtratoSaldoFinal: number; // 1528758.07
  pdfSaldoByRubrica: PdfRubricaRow[];
  pdfSaldoTotals: { approved: number; executed: number; remaining: number };
  pdfPlanSubtotals: Record<string, { approved: number; executed: number; remaining: number }>;
  pdfPlanUseYieldApproved: number;
  pdfPlanGrandTotal: { approved: number; executed: number; remaining: number };
  pdfBolsasTotals: { approved: number; executed: number; remaining: number };
  extratoTypeCashMap: Record<string, boolean>;
  extratoInitialRubricaBalance: Record<string, number>;
  extrato: ExtratoEntry[];
  rendimentoPeriods: RendimentoPeriod[];
}

export interface NotaItem {
  id: string;
  section: 'COMO USAR' | 'DIVERGÊNCIAS E PREMISSAS';
  title: string;
  content: string;
}

export interface ProjectState {
  version: number;
  meta: ProjectMeta;
  params: ProjectParams;
  bolsas: BolsaItem[];
  rubricas: RubricaItem[];
  scenarios: ScenarioConfig[];
  historical: HistoricalData;
  notas: NotaItem[];
}

// --- Computed output types ---

export interface ComputedExtratoRow extends ExtratoEntry {
  movesCash: boolean;
  cashValue: number;
  recalcBalance: number;
  diffBalance: number;
}

export interface ComputedRendimentoRow extends RendimentoPeriod {
  days: number;
  grossYield: number;
  irrf: number;
  iof: number;
  netYield: number;
  balanceBefore: number;
  avgDailyBalance: number;
  balanceEnd: number;
  avgBalanceTimesDays: number;
  periodNetRate: number;
  monthlyNetRateEq: number;
  monthlyGrossRateEq: number;
  irrfRatio: number;
}

export interface ComputedRendimento {
  rows: ComputedRendimentoRow[];
  totalDays: number;
  totalGross: number;
  totalIrrf: number;
  totalIof: number;
  totalNet: number;
  totalAvgBalanceTimesDays: number;
  avgDailyBalanceFull: number;
  dailyNetRateFull: number;
  monthlyNetRateFull: number;
  annualNetRateFull: number;
  netNoIof: number;
  avgTimesDaysNoIof: number;
  monthlyNetRateNoIof: number;
  diffVsPdfSaldo: number;
}

export interface ComputedBolsaRow extends BolsaItem {
  balance: number;
  lastPaidMonth: string | null;
  status: string;
  remainingQuotas: number;
  originalProjection: number;
  unusedOriginalBalance: number;
}

export interface ComputedRubricaRow extends RubricaItem {
  balance: number;
  effectiveSpend: number;
  balanceAfterProjection: number;
}

export interface ScenarioBolsaScheduleRow {
  bolsaId: string;
  order: number;
  name: string;
  status: string;
  unitValue: number;
  startMonth: number;
  originalMonths: number;
  extensionMonths: number;
  monthlyValues: number[];
  originalTotal: number;
  extensionTotal: number;
  grandTotal: number;
}

export interface ScenarioMonthlyFlow {
  monthIndex: number; // 1..N
  monthIso: string; // YYYY-MM
  monthLabel: string; // nov/26
  phase: 'Original' | 'Prorrogação';
  openingBalanceNoPc: number;
  transfers: number;
  bolsas: number;
  doaContracted: number;
  doaExtension: number;
  intlTravel: number;
  imus: number;
  otherRubricas: number;
  totalOutflows: number;
  avgBalanceNoPc: number;
  netYieldNoPc: number;
  doaOnYieldNoPc: number;
  closingBalanceNoPc: number;

  pcPurchase: number;
  openingBalanceWithPc: number;
  avgBalanceWithPc: number;
  netYieldWithPc: number;
  doaOnYieldWithPc: number;
  closingBalanceWithPc: number;
}

export interface ComputedScenario {
  config: ScenarioConfig;
  originalMonthsCount: number;
  horizonMonths: number;
  lastMonthIso: string;
  lastMonthLabel: string;
  effectiveSpreadMonths: number;
  effectivePcMonth: number;
  effectivePcMonthIso: string;
  effectivePcMonthLabel: string;
  effectiveNetMonthlyRate: number;
  capitalizationFactor: number;

  openingAccountBalance: number;
  totalTransfers: number;
  totalBolsasOriginal: number;
  totalBolsasExtension: number;
  totalDoaContracted: number;
  totalDoaExtension: number;
  totalIntlTravel: number;
  totalImus: number;
  totalOtherRubricas: number;
  surplusBeforeYield: number;
  totalNetYieldNoPc: number;
  totalDoaOnYieldNoPc: number;
  ceilingClosingBalance: number;
  lostYieldAfterPc: number;
  availableForComputers: number;

  computerUnitPrice: number;
  computersCount: number;
  residualAfterPurchase: number;
  computersInPlan: number;
  computersBeyondPlan: number;

  sumExtensionMonths: number;
  firstExtensionMonthPayroll: number;
  endOriginalBalanceNoPc: number;
  activePayrollPlusDoa: number;
  autonomyMonthsExactNoPc: number;
  autonomyMonthsIntNoPc: number;
  endOriginalBalanceReservingPlanPcs: number;
  autonomyMonthsExactWithPlanPcs: number;
  autonomyMonthsIntWithPlanPcs: number;

  checkFlowNoPcVsCeiling: number;
  checkFlowWithPcVsCapResidual: number;
  minMonthlyBalanceWithPc: number;
  isViable: boolean;
  statusText: string;

  bolsasSchedule: ScenarioBolsaScheduleRow[];
  monthlyFlow: ScenarioMonthlyFlow[];
}

export interface AuditCheck {
  id: number;
  label: string;
  value: number;
  status: 'OK' | 'VERIFICAR';
  intentionalNote?: string;
}

export interface ComputedOrcadoExecutado {
  receitasPdf: number;
  rendimentosPdf: number;
  totalReceitasFormula: number;
  receitasExtrato: number;
  rendimentosExtrato: number;
  totalReceitasExtrato: number;
  diffReceitasSaldoExtrato: number;
  diffRendimentosSaldoExtrato: number;
  diffTotalReceitasSaldoExtrato: number;

  rubricaRows: Array<{
    rubrica: string;
    approvedPdf: number;
    executedPdf: number;
    remainingPdf: number;
    remainingFormula: number;
    executedExtrato: number;
    diffSaldoExtrato: number;
    approvedPlanPrincipal: number;
    executedPlanAll: number;
    diffSaldoPlan: number;
    diffApprovedSaldoPlan: number;
  }>;

  totalDespesasApprovedPdf: number;
  totalDespesasExecutedPdf: number;
  totalDespesasRemainingPdf: number;
  totalDespesasRemainingFormula: number;
  totalDespesasExecutedExtrato: number;
  sumAbsDiffSaldoExtrato: number;
  totalPlanPrincipalApproved: number;
  totalPlanAllExecuted: number;
  sumAbsDiffSaldoPlan: number;
  diffTotalApprovedSaldoPlan: number;

  accountBalanceFormula: number; // C22
  accountBalancePdf: number; // C23
  extratoFinalBalance: number; // C24
  extratoCashReconstructed: number; // C25
  maxBalanceDiff: number; // C26

  planUseYieldApproved: number; // G78
  planUseYieldExecuted: number; // H78
  planPrincipalExecuted: number; // H79
  planGrandTotalApproved: number; // G80
  planGrandTotalExecuted: number; // H80
  planGrandTotalBalance: number; // J80
  sumAbsQtyUnitDiff: number; // K80
  sumAbsSubtotalPdfDiff: number; // SUMPRODUCT(ABS(Q30:Q80))

  unallocatedRevenue: number; // C85
  unincorporatedYield: number; // C86
  explainedBalance: number; // C87
  reconciliationDiff: number; // C88

  exoesqueletoApproved: number;
  exoesqueletoExecuted: number;
  exoesqueletoSavings: number;
  exoesqueletoPctExecuted: number;
}

export interface ComputedModel {
  originalMonthsCount: number;
  extensionStartMonthIso: string;
  extratoRows: ComputedExtratoRow[];
  extratoTotalDebito: number;
  extratoTotalCredito: number;
  extratoTotalCash: number;
  extratoSumAbsDiffBalance: number;
  extratoNonCashSum: number;
  doaPaidCount: number;
  doaRemainingCount: number;
  doaRemainingValue: number;
  doaContractRate: number;
  doaYieldRefCharged: number;
  doaYieldRefBase: number;
  intlTicketsToProject: number;
  intlTicketsCost: number;
  intlPerDiemToProject: number;
  intlPerDiemCost: number;
  intlTravelTotal: number;
  adoptedYieldRateMonthly: number;

  rendimento: ComputedRendimento;
  orcado: ComputedOrcadoExecutado;
  bolsas: ComputedBolsaRow[];
  bolsasTotals: {
    approvedTotal: number;
    executed: number;
    balance: number;
    originalProjection: number;
    unusedOriginalBalance: number;
    activeMonthlyPayroll: number;
    allWithBalanceMonthlyPayroll: number;
    diffApprovedVsPdf: number;
    diffExecutedVsPdfAndExtrato: number;
    diffBalanceVsPdf: number;
  };
  rubricas: ComputedRubricaRow[];
  rubricasTotals: {
    demais: number;
    imus: number;
    viagens: number;
    doa: number;
    totalSpend: number;
    diffViagensVsParams: number;
    releasedSavings: number;
    exoesqueletoSavings: number;
    sharedPcSavings: number;
  };
  scenarios: ComputedScenario[];
  audits: AuditCheck[];
  allAuditsOk: boolean;
  okAuditsCount: number;
}
