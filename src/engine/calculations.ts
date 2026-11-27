import type {
  AuditCheck,
  ComputedBolsaRow,
  ComputedExtratoRow,
  ComputedModel,
  ComputedOrcadoExecutado,
  ComputedRendimento,
  ComputedRendimentoRow,
  ComputedRubricaRow,
  ComputedScenario,
  ProjectState,
  ScenarioBolsaScheduleRow,
  ScenarioConfig,
  ScenarioMonthlyFlow,
} from '../types/model';
import {
  addMonths,
  daysBetweenInclusive,
  formatMonthLong,
  formatMonthShort,
  monthsBetweenInclusive,
  round2,
} from '../utils/format';

function computeAutonomyExact(balance: number, monthlyPayroll: number, r: number): number {
  if (monthlyPayroll <= 0 || balance <= 0) return 0;
  if (r <= 0) return balance / monthlyPayroll;
  const threshold = (monthlyPayroll * (1 + r / 2)) / r;
  if (threshold <= balance) return 999;
  return Math.log(threshold / (threshold - balance)) / Math.log(1 + r);
}

export function computeModel(state: ProjectState): ComputedModel {
  const { meta, params, bolsas, rubricas, scenarios, historical } = state;

  const originalMonthsCount = monthsBetweenInclusive(
    meta.firstProjectionMonth,
    meta.lastOriginalMonth
  );
  const extensionStartMonthIso = addMonths(meta.lastOriginalMonth, 1);

  // 1. Extrato reconstruction
  const runningByRubrica = new Map<string, number>();
  let extratoTotalDebito = 0;
  let extratoTotalCredito = 0;
  let extratoTotalCash = 0;
  let extratoSumAbsDiffBalance = 0;

  const extratoRows: ComputedExtratoRow[] = historical.extrato.map((row) => {
    const movesCash = historical.extratoTypeCashMap[row.tipo] ?? true;
    const cashValue = movesCash ? row.debito + row.credito : 0;
    const prev = runningByRubrica.has(row.rubrica)
      ? runningByRubrica.get(row.rubrica)!
      : (historical.extratoInitialRubricaBalance[row.rubrica] ?? 0);
    const recalcBalance = prev + row.debito + row.credito;
    runningByRubrica.set(row.rubrica, recalcBalance);

    const diffBalance = round2(recalcBalance - row.pdfBalance);

    extratoTotalDebito += row.debito;
    extratoTotalCredito += row.credito;
    extratoTotalCash += cashValue;
    extratoSumAbsDiffBalance += Math.abs(diffBalance);

    return {
      ...row,
      movesCash,
      cashValue,
      recalcBalance,
      diffBalance,
    };
  });

  const extratoFinalBalance = extratoTotalDebito + extratoTotalCredito;
  const extratoNonCashSum = round2(extratoFinalBalance - extratoTotalCash);

  // 2. Rendimento (historical weighted net yield)
  const YIELD_RUBRICA = 'Rendimentos de Aplicações Financeiras';
  let totalDays = 0;
  let totalGross = 0;
  let totalIrrf = 0;
  let totalIof = 0;
  let totalNet = 0;
  let totalAvgBalanceTimesDays = 0;
  let netNoIof = 0;
  let avgTimesDaysNoIof = 0;

  const rendimentoRows: ComputedRendimentoRow[] = historical.rendimentoPeriods.map((p) => {
    const days = Math.max(1, daysBetweenInclusive(p.startDate, p.endDate));
    let grossYield = 0;
    let irrf = 0;
    let iof = 0;
    let balanceBefore = 0;
    let weightedWithin = 0;
    let balanceEnd = 0;

    for (const r of extratoRows) {
      if (r.dataPag < p.startDate) {
        balanceBefore += r.cashValue;
      }
      if (r.dataPag <= p.endDate) {
        balanceEnd += r.cashValue;
      }
      if (r.dataPag >= p.startDate && r.dataPag <= p.endDate) {
        const weightDays = daysBetweenInclusive(r.dataPag, p.endDate);
        weightedWithin += r.cashValue * weightDays;

        if (r.rubrica === YIELD_RUBRICA) {
          if (r.tipo === 'Aplicação Financeira') grossYield += r.credito;
          if (r.tipo === 'IRRF Pessoa Jurídica') irrf += r.debito;
          if (r.tipo === 'IOF') iof += r.debito;
        }
      }
    }

    const netYield = grossYield + irrf + iof;
    const avgDailyBalance = balanceBefore + weightedWithin / days;
    const avgBalanceTimesDays = avgDailyBalance * days;
    const periodNetRate = avgDailyBalance > 0 ? netYield / avgDailyBalance : 0;
    const monthlyNetRateEq =
      avgBalanceTimesDays > 0 ? Math.pow(1 + netYield / avgBalanceTimesDays, 365 / 12) - 1 : 0;
    const monthlyGrossRateEq =
      avgBalanceTimesDays > 0 ? Math.pow(1 + grossYield / avgBalanceTimesDays, 365 / 12) - 1 : 0;
    const irrfRatio = grossYield > 0 ? -irrf / grossYield : 0;

    totalDays += days;
    totalGross += grossYield;
    totalIrrf += irrf;
    totalIof += iof;
    totalNet += netYield;
    totalAvgBalanceTimesDays += avgBalanceTimesDays;

    if (Math.abs(iof) < 1e-6) {
      netNoIof += netYield;
      avgTimesDaysNoIof += avgBalanceTimesDays;
    }

    return {
      ...p,
      days,
      grossYield,
      irrf,
      iof,
      netYield,
      balanceBefore,
      avgDailyBalance,
      balanceEnd,
      avgBalanceTimesDays,
      periodNetRate,
      monthlyNetRateEq,
      monthlyGrossRateEq,
      irrfRatio,
    };
  });

  const avgDailyBalanceFull = totalDays > 0 ? totalAvgBalanceTimesDays / totalDays : 0;
  const dailyNetRateFull = totalAvgBalanceTimesDays > 0 ? totalNet / totalAvgBalanceTimesDays : 0;
  const monthlyNetRateFull = Math.pow(1 + dailyNetRateFull, 365 / 12) - 1;
  const annualNetRateFull = Math.pow(1 + dailyNetRateFull, 365) - 1;
  const monthlyNetRateNoIof =
    avgTimesDaysNoIof > 0 ? Math.pow(1 + netNoIof / avgTimesDaysNoIof, 365 / 12) - 1 : 0;
  const diffVsPdfSaldo = round2(totalNet - historical.pdfRendimentosAcumulados);

  const rendimento: ComputedRendimento = {
    rows: rendimentoRows,
    totalDays,
    totalGross,
    totalIrrf,
    totalIof,
    totalNet,
    totalAvgBalanceTimesDays,
    avgDailyBalanceFull,
    dailyNetRateFull,
    monthlyNetRateFull,
    annualNetRateFull,
    netNoIof,
    avgTimesDaysNoIof,
    monthlyNetRateNoIof,
    diffVsPdfSaldo,
  };

  const adoptedYieldRateMonthly =
    params.yieldRateMode === 'full'
      ? monthlyNetRateFull
      : params.yieldRateMode === 'no_iof'
        ? monthlyNetRateNoIof
        : params.customYieldRateMonthly;

  // 3. Orcado_x_Executado reconciliation
  const sumExtratoNetByRubrica = (rubName: string) =>
    extratoRows
      .filter((r) => r.rubrica === rubName)
      .reduce((acc, r) => acc + r.debito + r.credito, 0);

  const receitasExtrato = sumExtratoNetByRubrica('Receitas');
  const rendimentosExtrato = sumExtratoNetByRubrica(YIELD_RUBRICA);
  const totalReceitasFormula = historical.pdfReceitas + historical.pdfRendimentosAcumulados;
  const totalReceitasExtrato = receitasExtrato + rendimentosExtrato;
  const diffReceitasSaldoExtrato = round2(historical.pdfReceitas - receitasExtrato);
  const diffRendimentosSaldoExtrato = round2(
    historical.pdfRendimentosAcumulados - rendimentosExtrato
  );
  const diffTotalReceitasSaldoExtrato = round2(totalReceitasFormula - totalReceitasExtrato);

  // Plan items = bolsas (non-reallocation have approvedTotal > 0; reallocation have approvedTotal = 0 & executed = 0) + rubricas
  const planItems = [
    ...bolsas
      .filter((b) => !b.isReallocation)
      .map((b) => ({
        grouping: 'Principal' as const,
        rubrica: 'Bolsas',
        approvedQty: b.approvedQty,
        unitValue: b.planUnitValue,
        approvedTotal: b.approvedTotal,
        executed: b.executed,
        pdfBalance: b.approvedTotal - b.executed,
      })),
    ...rubricas.map((r) => ({
      grouping: r.grouping,
      rubrica: r.rubrica,
      approvedQty: r.approvedQty,
      unitValue: r.unitValue,
      approvedTotal: r.approvedTotal,
      executed: r.executed,
      pdfBalance: r.pdfBalance,
    })),
  ];

  const rubricaRows = historical.pdfSaldoByRubrica.map((row) => {
    const remainingFormula = row.approved - row.executed;
    const executedExtrato = -sumExtratoNetByRubrica(row.rubrica);
    const diffSaldoExtrato = round2(row.executed - executedExtrato);

    const approvedPlanPrincipal = planItems
      .filter((it) => it.grouping === 'Principal' && it.rubrica === row.rubrica)
      .reduce((acc, it) => acc + it.approvedTotal, 0);

    const executedPlanAll = planItems
      .filter((it) => it.rubrica === row.rubrica)
      .reduce((acc, it) => acc + it.executed, 0);

    const diffSaldoPlan = round2(row.executed - executedPlanAll);
    const diffApprovedSaldoPlan = round2(row.approved - approvedPlanPrincipal);

    return {
      rubrica: row.rubrica,
      approvedPdf: row.approved,
      executedPdf: row.executed,
      remainingPdf: row.remaining,
      remainingFormula,
      executedExtrato,
      diffSaldoExtrato,
      approvedPlanPrincipal,
      executedPlanAll,
      diffSaldoPlan,
      diffApprovedSaldoPlan,
    };
  });

  const totalDespesasApprovedPdf = rubricaRows.reduce((s, r) => s + r.approvedPdf, 0);
  const totalDespesasExecutedPdf = rubricaRows.reduce((s, r) => s + r.executedPdf, 0);
  const totalDespesasRemainingPdf = rubricaRows.reduce((s, r) => s + r.remainingPdf, 0);
  const totalDespesasRemainingFormula = rubricaRows.reduce((s, r) => s + r.remainingFormula, 0);
  const totalDespesasExecutedExtrato = rubricaRows.reduce((s, r) => s + r.executedExtrato, 0);
  const sumAbsDiffSaldoExtrato = rubricaRows.reduce((s, r) => s + Math.abs(r.diffSaldoExtrato), 0);
  const totalPlanPrincipalApproved = rubricaRows.reduce((s, r) => s + r.approvedPlanPrincipal, 0);
  const totalPlanAllExecuted = rubricaRows.reduce((s, r) => s + r.executedPlanAll, 0);
  const sumAbsDiffSaldoPlan = rubricaRows.reduce((s, r) => s + Math.abs(r.diffSaldoPlan), 0);
  const diffTotalApprovedSaldoPlan = rubricaRows.reduce(
    (s, r) => s + r.diffApprovedSaldoPlan,
    0
  );

  const accountBalanceFormula = totalReceitasFormula - totalDespesasExecutedPdf;
  const accountBalancePdf = historical.pdfSaldoConvenio;
  const balances4 = [
    accountBalanceFormula,
    accountBalancePdf,
    extratoFinalBalance,
    extratoTotalCash,
  ];
  const maxBalanceDiff = round2(Math.max(...balances4) - Math.min(...balances4));

  const planUseYieldApproved = planItems
    .filter((i) => i.grouping === 'Uso de rendimentos')
    .reduce((s, i) => s + i.approvedTotal, 0);
  const planUseYieldExecuted = planItems
    .filter((i) => i.grouping === 'Uso de rendimentos')
    .reduce((s, i) => s + i.executed, 0);
  const planPrincipalExecuted = planItems
    .filter((i) => i.grouping === 'Principal')
    .reduce((s, i) => s + i.executed, 0);
  const planGrandTotalApproved = planUseYieldApproved + totalPlanPrincipalApproved;
  const planGrandTotalExecuted = planUseYieldExecuted + planPrincipalExecuted;
  const planGrandTotalBalance = planGrandTotalApproved - planGrandTotalExecuted;

  const sumAbsQtyUnitDiff = planItems.reduce(
    (s, i) => s + Math.abs(round2(i.approvedQty * i.unitValue - i.approvedTotal)),
    0
  );

  let sumAbsSubtotalPdfDiff = 0;
  for (const [key, pdfSub] of Object.entries(historical.pdfPlanSubtotals)) {
    const [grp, rubName] = key.split('::');
    const matched = planItems.filter((i) => i.grouping === grp && i.rubrica === rubName);
    const app = matched.reduce((s, i) => s + i.approvedTotal, 0);
    const exe = matched.reduce((s, i) => s + i.executed, 0);
    const bal = app - exe;
    sumAbsSubtotalPdfDiff += round2(
      Math.abs(app - pdfSub.approved) +
        Math.abs(exe - pdfSub.executed) +
        Math.abs(bal - pdfSub.remaining)
    );
  }
  sumAbsSubtotalPdfDiff += Math.abs(
    round2(planUseYieldApproved - historical.pdfPlanUseYieldApproved)
  );
  const sumPdfBalances = planItems.reduce((s, i) => s + i.pdfBalance, 0);
  sumAbsSubtotalPdfDiff += round2(
    Math.abs(planGrandTotalApproved - historical.pdfPlanGrandTotal.approved) +
      Math.abs(planGrandTotalExecuted - historical.pdfPlanGrandTotal.executed) +
      Math.abs(planGrandTotalBalance - historical.pdfPlanGrandTotal.remaining) +
      Math.abs(sumPdfBalances - historical.pdfPlanGrandTotal.remaining)
  );

  const unallocatedRevenue = historical.pdfReceitas - totalPlanPrincipalApproved;
  const unincorporatedYield = historical.pdfRendimentosAcumulados - planUseYieldApproved;
  const explainedBalance = planGrandTotalBalance + unallocatedRevenue + unincorporatedYield;
  const reconciliationDiff = round2(explainedBalance - accountBalanceFormula);

  const exoItem = rubricas.find((r) => r.item.toLowerCase().includes('exoesqueleto'));
  const exoesqueletoApproved = exoItem?.approvedTotal ?? 0;
  const exoesqueletoExecuted = exoItem?.executed ?? 0;
  const exoesqueletoSavings = exoesqueletoApproved - exoesqueletoExecuted;
  const exoesqueletoPctExecuted =
    exoesqueletoApproved > 0 ? exoesqueletoExecuted / exoesqueletoApproved : 0;

  const orcado: ComputedOrcadoExecutado = {
    receitasPdf: historical.pdfReceitas,
    rendimentosPdf: historical.pdfRendimentosAcumulados,
    totalReceitasFormula,
    receitasExtrato,
    rendimentosExtrato,
    totalReceitasExtrato,
    diffReceitasSaldoExtrato,
    diffRendimentosSaldoExtrato,
    diffTotalReceitasSaldoExtrato,
    rubricaRows,
    totalDespesasApprovedPdf,
    totalDespesasExecutedPdf,
    totalDespesasRemainingPdf,
    totalDespesasRemainingFormula,
    totalDespesasExecutedExtrato,
    sumAbsDiffSaldoExtrato,
    totalPlanPrincipalApproved,
    totalPlanAllExecuted,
    sumAbsDiffSaldoPlan,
    diffTotalApprovedSaldoPlan,
    accountBalanceFormula,
    accountBalancePdf,
    extratoFinalBalance,
    extratoCashReconstructed: extratoTotalCash,
    maxBalanceDiff,
    planUseYieldApproved,
    planUseYieldExecuted,
    planPrincipalExecuted,
    planGrandTotalApproved,
    planGrandTotalExecuted,
    planGrandTotalBalance,
    sumAbsQtyUnitDiff,
    sumAbsSubtotalPdfDiff,
    unallocatedRevenue,
    unincorporatedYield,
    explainedBalance,
    reconciliationDiff,
    exoesqueletoApproved,
    exoesqueletoExecuted,
    exoesqueletoSavings,
    exoesqueletoPctExecuted,
  };

  // 4. Derived parameters (DOA & International Travel)
  const doaPaidCount = extratoRows.filter((r) => r.historico.startsWith('DOA Mensal')).length;
  const doaRemainingCount = Math.max(0, params.doaTotalInstallments - doaPaidCount);
  const doaMainRubrica = rubricas.find((r) => r.linkType === 'doa_remaining');
  const doaApprovedTotal = doaMainRubrica?.approvedTotal ?? 436800;
  const doaRemainingValue = doaMainRubrica
    ? doaMainRubrica.approvedTotal - doaMainRubrica.executed
    : 169866.63;
  const doaContractRate =
    historical.pdfReceitas > 0 ? doaApprovedTotal / historical.pdfReceitas : 0.15;

  const doaYieldRubrica = rubricas.find((r) => r.linkType === 'doa_yield');
  const intlPerDiemRubrica = rubricas.find((r) => r.linkType === 'intl_per_diem');
  const doaYieldRefCharged = doaYieldRubrica?.executed ?? 6561.64;
  const doaYieldRefBase = intlPerDiemRubrica?.approvedTotal ?? 30463.68;

  const intlTicketsToProject = Math.max(0, params.intlTicketsTotal - params.intlTicketsPlanned);
  const intlTicketsCost = intlTicketsToProject * params.intlTicketUnitPrice;
  const intlPerDiemToProject = Math.max(0, params.intlPerDiemTotal - params.intlPerDiemAlreadyPaid);
  const intlPerDiemCost = intlPerDiemToProject * params.intlPerDiemUsd * params.usdBrlRate;
  const intlTravelTotal = intlTicketsCost + intlPerDiemCost;

  // 5. Bolsas computed
  const prevMonthBeforeProj = `${addMonths(meta.firstProjectionMonth, -1)}-01`;
  const computedBolsas: ComputedBolsaRow[] = bolsas.map((b) => {
    const balance = b.approvedTotal - b.executed;
    let lastPaidMonth: string | null = null;
    if (b.extractName) {
      for (const ex of extratoRows) {
        if (ex.beneficiario === b.extractName && ex.mesRef) {
          if (!lastPaidMonth || ex.mesRef > lastPaidMonth) {
            lastPaidMonth = ex.mesRef;
          }
        }
      }
    }

    let status: string;
    if (b.statusOverride) {
      status = b.statusOverride;
    } else if (balance <= 0) {
      status = 'Encerrada (saldo zero)';
    } else if (b.executed === 0) {
      status = 'Vaga / não iniciada';
    } else if (lastPaidMonth && lastPaidMonth >= prevMonthBeforeProj) {
      status = 'Ativa';
    } else {
      status = 'Inativa (sem pagamento recente)';
    }

    const remainingQuotas = b.currentUnitValue === 0 ? 0 : Math.max(0, balance) / b.currentUnitValue;
    const originalProjection = b.originalMonths * b.currentUnitValue;
    const unusedOriginalBalance = balance - originalProjection;

    return {
      ...b,
      balance,
      lastPaidMonth,
      status,
      remainingQuotas,
      originalProjection,
      unusedOriginalBalance,
    };
  });

  const bolsasApprovedTotal = computedBolsas.reduce((s, b) => s + b.approvedTotal, 0);
  const bolsasExecutedTotal = computedBolsas.reduce((s, b) => s + b.executed, 0);
  const bolsasBalanceTotal = computedBolsas.reduce((s, b) => s + b.balance, 0);
  const bolsasOriginalProjTotal = computedBolsas.reduce((s, b) => s + b.originalProjection, 0);
  const bolsasUnusedTotal = computedBolsas.reduce((s, b) => s + b.unusedOriginalBalance, 0);
  const activeMonthlyPayroll = computedBolsas
    .filter((b) => b.status === 'Ativa')
    .reduce((s, b) => s + b.currentUnitValue, 0);
  const allWithBalanceMonthlyPayroll = computedBolsas
    .filter((b) => b.balance > 0)
    .reduce((s, b) => s + b.currentUnitValue, 0);

  const bolsasExecutedExtrato = -sumExtratoNetByRubrica('Bolsas');
  const diffApprovedVsPdf = round2(bolsasApprovedTotal - historical.pdfBolsasTotals.approved);
  const diffExecutedVsPdfAndExtrato = round2(
    Math.abs(bolsasExecutedTotal - historical.pdfBolsasTotals.executed) +
      Math.abs(bolsasExecutedTotal - bolsasExecutedExtrato)
  );
  const diffBalanceVsPdf = round2(bolsasBalanceTotal - historical.pdfBolsasTotals.remaining);

  // 6. Rubricas computed
  const computedRubricas: ComputedRubricaRow[] = rubricas.map((r) => {
    const balance = r.approvedTotal - r.executed;
    let effectiveSpend = r.plannedSpend;
    if (r.linkType === 'intl_tickets') effectiveSpend = intlTicketsCost;
    else if (r.linkType === 'intl_per_diem') effectiveSpend = intlPerDiemCost;
    else if (r.linkType === 'doa_remaining')
      effectiveSpend = params.payRemainingContractedDoa ? doaRemainingValue : 0;
    else if (r.linkType === 'doa_yield' || r.linkType === 'computers_result') effectiveSpend = 0;

    const balanceAfterProjection = balance - effectiveSpend;
    return {
      ...r,
      balance,
      effectiveSpend,
      balanceAfterProjection,
    };
  });

  const sumRubByCat = (cat: string) =>
    computedRubricas
      .filter((r) => r.category === cat)
      .reduce((s, r) => s + r.effectiveSpend, 0);

  const rubDemais = sumRubByCat('Demais rubricas');
  const rubImus = sumRubByCat('IMUs');
  const rubViagens = sumRubByCat('Viagens internacionais');
  const rubDoa = sumRubByCat('DOA');
  const rubTotalSpend = computedRubricas.reduce((s, r) => s + r.effectiveSpend, 0);
  const diffViagensVsParams = round2(rubViagens - intlTravelTotal);
  const releasedSavings = computedRubricas
    .filter((r) => r.balanceAfterProjection > 0 && r.category !== 'Computadores (resultado)')
    .reduce((s, r) => s + r.balanceAfterProjection, 0);
  const exoRub = computedRubricas.find((r) => r.item.toLowerCase().includes('exoesqueleto'));
  const sharedPcRub = computedRubricas.find((r) => r.item.toLowerCase().includes('compartilhado'));

  // 7. Compute each scenario
  const computeScenario = (cfg: ScenarioConfig): ComputedScenario => {
    const horizonMonths = originalMonthsCount + cfg.extensionMonths;
    const lastMonthIso = addMonths(meta.firstProjectionMonth, horizonMonths - 1);
    const effectiveSpreadMonths = Math.min(
      Math.max(1, params.nonScholarshipSpreadMonths),
      horizonMonths
    );
    const effectivePcMonth = Math.min(
      Math.max(1, params.computerPurchaseMonth),
      horizonMonths
    );
    const effectivePcMonthIso = addMonths(meta.firstProjectionMonth, effectivePcMonth - 1);

    const effectiveNetMonthlyRate = params.considerFutureYield
      ? adoptedYieldRateMonthly * (1 - (params.doaOnFutureYield ? params.doaYieldRate : 0))
      : 0;

    const capitalizationFactor =
      (1 + effectiveNetMonthlyRate / 2) *
      Math.pow(1 + effectiveNetMonthlyRate, horizonMonths - effectivePcMonth);

    // Build scholarship monthly schedule
    const bolsasSchedule: ScenarioBolsaScheduleRow[] = computedBolsas.map((b) => {
      const extMonths = b.extensionMonths[cfg.id] ?? 0;
      const monthlyValues: number[] = [];
      let originalTotal = 0;
      let extensionTotal = 0;

      for (let m = 1; m <= horizonMonths; m++) {
        let amount = 0;
        if (m <= originalMonthsCount) {
          if (m >= b.startMonth) {
            const frac = Math.max(0, Math.min(1, b.originalMonths - (m - b.startMonth)));
            amount = b.currentUnitValue * frac;
          }
          originalTotal += amount;
        } else {
          const frac = Math.max(0, Math.min(1, extMonths - (m - originalMonthsCount - 1)));
          amount = b.currentUnitValue * frac;
          extensionTotal += amount;
        }
        monthlyValues.push(amount);
      }

      return {
        bolsaId: b.id,
        order: b.order,
        name: b.name,
        status: b.status,
        unitValue: b.currentUnitValue,
        startMonth: b.startMonth,
        originalMonths: b.originalMonths,
        extensionMonths: extMonths,
        monthlyValues,
        originalTotal,
        extensionTotal,
        grandTotal: originalTotal + extensionTotal,
      };
    });

    const sumExtensionMonths = bolsasSchedule.reduce((s, b) => s + b.extensionMonths, 0);
    const totalBolsasOriginal = bolsasSchedule.reduce((s, b) => s + b.originalTotal, 0);
    const totalBolsasExtension = bolsasSchedule.reduce((s, b) => s + b.extensionTotal, 0);

    // Pass 1: Cash flow WITHOUT buying computers
    const pass1Rows: Array<{
      monthIndex: number;
      monthIso: string;
      monthLabel: string;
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
    }> = [];

    let runningNoPc = accountBalanceFormula;
    let totalTransfers = 0;
    let totalDoaContracted = 0;
    let totalDoaExtension = 0;
    let totalIntlTravel = 0;
    let totalImus = 0;
    let totalOtherRubricas = 0;
    let totalNetYieldNoPc = 0;
    let totalDoaOnYieldNoPc = 0;

    for (let m = 1; m <= horizonMonths; m++) {
      const monthIso = addMonths(meta.firstProjectionMonth, m - 1);
      const phase: 'Original' | 'Prorrogação' =
        m <= originalMonthsCount ? 'Original' : 'Prorrogação';

      const transfers = params.futureTransfers
        .filter((t) => t.month === monthIso)
        .reduce((s, t) => s + t.amount, 0);

      const bolsasMonth = bolsasSchedule.reduce((s, b) => s + b.monthlyValues[m - 1], 0);

      const doaContracted =
        params.payRemainingContractedDoa &&
        doaRemainingCount > 0 &&
        m >= params.doaNextInstallmentMonth &&
        m < params.doaNextInstallmentMonth + doaRemainingCount
          ? doaRemainingValue / doaRemainingCount
          : 0;

      const doaExtension =
        params.chargeAdditionalDoaOnExtension && m > originalMonthsCount
          ? params.additionalDoaMonthly
          : 0;

      const intlTravel = m <= effectiveSpreadMonths ? rubViagens / effectiveSpreadMonths : 0;
      const imus = m <= effectiveSpreadMonths ? rubImus / effectiveSpreadMonths : 0;
      const otherRubricas = m <= effectiveSpreadMonths ? rubDemais / effectiveSpreadMonths : 0;

      const totalOutflows =
        bolsasMonth + doaContracted + doaExtension + intlTravel + imus + otherRubricas;

      const avgBalanceNoPc = Math.max(0, runningNoPc + (transfers - totalOutflows) / 2);
      const netYieldNoPc = params.considerFutureYield
        ? adoptedYieldRateMonthly * avgBalanceNoPc
        : 0;
      const doaOnYieldNoPc =
        (params.doaOnFutureYield ? params.doaYieldRate * netYieldNoPc : 0) +
        (m === 1 && params.doaOnAccumulatedYield
          ? params.doaYieldRate * unincorporatedYield
          : 0);

      const closingBalanceNoPc =
        runningNoPc + transfers - totalOutflows + netYieldNoPc - doaOnYieldNoPc;

      totalTransfers += transfers;
      totalDoaContracted += doaContracted;
      totalDoaExtension += doaExtension;
      totalIntlTravel += intlTravel;
      totalImus += imus;
      totalOtherRubricas += otherRubricas;
      totalNetYieldNoPc += netYieldNoPc;
      totalDoaOnYieldNoPc += doaOnYieldNoPc;

      pass1Rows.push({
        monthIndex: m,
        monthIso,
        monthLabel: formatMonthShort(monthIso),
        phase,
        openingBalanceNoPc: runningNoPc,
        transfers,
        bolsas: bolsasMonth,
        doaContracted,
        doaExtension,
        intlTravel,
        imus,
        otherRubricas,
        totalOutflows,
        avgBalanceNoPc,
        netYieldNoPc,
        doaOnYieldNoPc,
        closingBalanceNoPc,
      });

      runningNoPc = closingBalanceNoPc;
    }

    const surplusBeforeYield =
      accountBalanceFormula +
      totalTransfers -
      (totalBolsasOriginal +
        totalBolsasExtension +
        totalDoaContracted +
        totalDoaExtension +
        totalIntlTravel +
        totalImus +
        totalOtherRubricas);

    const ceilingClosingBalance = surplusBeforeYield + totalNetYieldNoPc - totalDoaOnYieldNoPc;
    const availableForComputers =
      ceilingClosingBalance >= 0
        ? ceilingClosingBalance / capitalizationFactor
        : ceilingClosingBalance;
    const lostYieldAfterPc = ceilingClosingBalance - availableForComputers;

    const computersCount =
      params.computerUnitPrice <= 0
        ? 0
        : Math.max(0, Math.floor(availableForComputers / params.computerUnitPrice));
    const residualAfterPurchase =
      availableForComputers - computersCount * params.computerUnitPrice;
    const computersBeyondPlan = computersCount - params.computersInPlan;

    // Pass 2: Cash flow WITH computer purchase
    let runningWithPc = accountBalanceFormula;
    let minMonthlyBalanceWithPc = Infinity;
    const monthlyFlow: ScenarioMonthlyFlow[] = pass1Rows.map((p1) => {
      const pcPurchase =
        p1.monthIndex === effectivePcMonth ? computersCount * params.computerUnitPrice : 0;
      const openingBalanceWithPc = runningWithPc;
      const avgBalanceWithPc = Math.max(
        0,
        openingBalanceWithPc + (p1.transfers - p1.totalOutflows - pcPurchase) / 2
      );
      const netYieldWithPc = params.considerFutureYield
        ? adoptedYieldRateMonthly * avgBalanceWithPc
        : 0;
      const doaOnYieldWithPc =
        (params.doaOnFutureYield ? params.doaYieldRate * netYieldWithPc : 0) +
        (p1.monthIndex === 1 && params.doaOnAccumulatedYield
          ? params.doaYieldRate * unincorporatedYield
          : 0);
      const closingBalanceWithPc =
        openingBalanceWithPc +
        p1.transfers -
        p1.totalOutflows -
        pcPurchase +
        netYieldWithPc -
        doaOnYieldWithPc;

      if (closingBalanceWithPc < minMonthlyBalanceWithPc) {
        minMonthlyBalanceWithPc = closingBalanceWithPc;
      }
      runningWithPc = closingBalanceWithPc;

      return {
        ...p1,
        pcPurchase,
        openingBalanceWithPc,
        avgBalanceWithPc,
        netYieldWithPc,
        doaOnYieldWithPc,
        closingBalanceWithPc,
      };
    });

    const lastFlow = monthlyFlow[monthlyFlow.length - 1];
    const endOriginalFlow = monthlyFlow[Math.min(originalMonthsCount, monthlyFlow.length) - 1];
    const firstExtFlow = monthlyFlow[originalMonthsCount];

    const firstExtensionMonthPayroll = firstExtFlow?.bolsas ?? 0;
    const endOriginalBalanceNoPc = endOriginalFlow?.closingBalanceNoPc ?? 0;
    const activePayrollPlusDoa =
      activeMonthlyPayroll +
      (params.chargeAdditionalDoaOnExtension ? params.additionalDoaMonthly : 0);

    const autonomyMonthsExactNoPc = computeAutonomyExact(
      endOriginalBalanceNoPc,
      activePayrollPlusDoa,
      effectiveNetMonthlyRate
    );
    const autonomyMonthsIntNoPc = Math.floor(autonomyMonthsExactNoPc + 1e-9);

    const endOriginalBalanceReservingPlanPcs =
      endOriginalBalanceNoPc -
      params.computersInPlan *
        params.computerUnitPrice *
        (1 + effectiveNetMonthlyRate / 2) *
        Math.pow(1 + effectiveNetMonthlyRate, originalMonthsCount - effectivePcMonth);

    const autonomyMonthsExactWithPlanPcs = computeAutonomyExact(
      endOriginalBalanceReservingPlanPcs,
      activePayrollPlusDoa,
      effectiveNetMonthlyRate
    );
    const autonomyMonthsIntWithPlanPcs = Math.floor(autonomyMonthsExactWithPlanPcs + 1e-9);

    const checkFlowNoPcVsCeiling = round2(
      (lastFlow?.closingBalanceNoPc ?? 0) - ceilingClosingBalance
    );
    const capResidual =
      residualAfterPurchase >= 0
        ? residualAfterPurchase * capitalizationFactor
        : residualAfterPurchase;
    const checkFlowWithPcVsCapResidual = round2(
      (lastFlow?.closingBalanceWithPc ?? 0) - capResidual
    );

    const isViable = minMonthlyBalanceWithPc >= -0.005;
    const statusText = isViable
      ? 'OK'
      : 'DÉFICIT: reduza meses de bolsa ou outras rubricas';

    return {
      config: cfg,
      originalMonthsCount,
      horizonMonths,
      lastMonthIso,
      lastMonthLabel: formatMonthLong(lastMonthIso),
      effectiveSpreadMonths,
      effectivePcMonth,
      effectivePcMonthIso,
      effectivePcMonthLabel: formatMonthLong(effectivePcMonthIso),
      effectiveNetMonthlyRate,
      capitalizationFactor,
      openingAccountBalance: accountBalanceFormula,
      totalTransfers,
      totalBolsasOriginal,
      totalBolsasExtension,
      totalDoaContracted,
      totalDoaExtension,
      totalIntlTravel,
      totalImus,
      totalOtherRubricas,
      surplusBeforeYield,
      totalNetYieldNoPc,
      totalDoaOnYieldNoPc,
      ceilingClosingBalance,
      lostYieldAfterPc,
      availableForComputers,
      computerUnitPrice: params.computerUnitPrice,
      computersCount,
      residualAfterPurchase,
      computersInPlan: params.computersInPlan,
      computersBeyondPlan,
      sumExtensionMonths,
      firstExtensionMonthPayroll,
      endOriginalBalanceNoPc,
      activePayrollPlusDoa,
      autonomyMonthsExactNoPc,
      autonomyMonthsIntNoPc,
      endOriginalBalanceReservingPlanPcs,
      autonomyMonthsExactWithPlanPcs,
      autonomyMonthsIntWithPlanPcs,
      checkFlowNoPcVsCeiling,
      checkFlowWithPcVsCapResidual,
      minMonthlyBalanceWithPc,
      isViable,
      statusText,
      bolsasSchedule,
      monthlyFlow,
    };
  };

  const computedScenarios = scenarios.map(computeScenario);

  // 8. All 16 Audit Checks (matching Resumo rows 57..72)
  const pdfTotalsDiff =
    Math.abs(round2(totalDespesasApprovedPdf - historical.pdfSaldoTotals.approved)) +
    Math.abs(round2(totalDespesasExecutedPdf - historical.pdfSaldoTotals.executed)) +
    Math.abs(round2(totalDespesasRemainingPdf - historical.pdfSaldoTotals.remaining));

  const extratoTotalsPdfDiff =
    Math.abs(round2(extratoTotalDebito - historical.pdfExtratoTotalDebito)) +
    Math.abs(round2(extratoTotalCredito - historical.pdfExtratoTotalCredito));

  const checkScenariosNoPc = computedScenarios.reduce(
    (s, sc) => s + Math.abs(sc.checkFlowNoPcVsCeiling),
    0
  );
  const checkScenariosWithPc = computedScenarios.reduce(
    (s, sc) => s + Math.abs(sc.checkFlowWithPcVsCapResidual),
    0
  );

  const makeAudit = (
    id: number,
    label: string,
    value: number,
    intentionalNote?: string
  ): AuditCheck => ({
    id,
    label,
    value: round2(value),
    status: Math.abs(value) < 0.005 ? 'OK' : 'VERIFICAR',
    intentionalNote,
  });

  const intentionalYieldNote =
    'Diferença esperada de R$ 54.776,40 referente à atualização do rendimento acumulado (R$ 136.000,00 vs R$ 81.223,60 dos PDFs históricos até out/2026).';

  const audits: AuditCheck[] = [
    makeAudit(
      1,
      'Executado por rubrica: PDF Saldo − Extrato (soma das diferenças absolutas)',
      sumAbsDiffSaldoExtrato
    ),
    makeAudit(
      2,
      'Executado por rubrica: PDF Saldo − Plano de Trabalho (soma das diferenças absolutas)',
      sumAbsDiffSaldoPlan
    ),
    makeAudit(
      3,
      'Totais do PDF Saldo (aprovado, executado, remanescente) − fórmulas',
      pdfTotalsDiff
    ),
    makeAudit(
      4,
      'Receitas e rendimentos: PDF Saldo − Extrato',
      Math.abs(diffTotalReceitasSaldoExtrato),
      intentionalYieldNote
    ),
    makeAudit(
      5,
      'Saldo do convênio: fórmula, PDF Saldo, Extrato e caixa reconstruído (maior diferença)',
      maxBalanceDiff,
      intentionalYieldNote
    ),
    makeAudit(
      6,
      'Subtotais e total geral do Plano de Trabalho: fórmulas − PDF',
      sumAbsSubtotalPdfDiff
    ),
    makeAudit(
      7,
      'Plano de Trabalho: quantidade × valor unitário − total, em todos os itens',
      sumAbsQtyUnitDiff
    ),
    makeAudit(
      8,
      'Reconciliação saldo em conta × saldos do plano',
      Math.abs(reconciliationDiff)
    ),
    makeAudit(9, 'Extrato: totais de débito e crédito − PDF', extratoTotalsPdfDiff),
    makeAudit(
      10,
      'Extrato: saldo acumulado recalculado − saldo do PDF, nos 201 lançamentos',
      extratoSumAbsDiffBalance
    ),
    makeAudit(
      11,
      'Extrato: provisionamentos/empenhos somam zero',
      Math.abs(extratoNonCashSum)
    ),
    makeAudit(
      12,
      'Rendimento líquido: tabela por competência − PDF Saldo',
      Math.abs(diffVsPdfSaldo),
      intentionalYieldNote
    ),
    makeAudit(
      13,
      'Bolsas: totais da aba Bolsas − Plano de Trabalho e Extrato',
      Math.abs(diffApprovedVsPdf) +
        Math.abs(diffExecutedVsPdfAndExtrato) +
        Math.abs(diffBalanceVsPdf)
    ),
    makeAudit(
      14,
      'Viagens internacionais: Rubricas − Parâmetros',
      Math.abs(diffViagensVsParams)
    ),
    makeAudit(15, 'Cenários: fluxo mensal − resultado (sem compra)', checkScenariosNoPc),
    makeAudit(
      16,
      'Cenários: fluxo mensal com a compra − residual capitalizado',
      checkScenariosWithPc
    ),
  ];

  const okAuditsCount = audits.filter((a) => a.status === 'OK').length;

  return {
    originalMonthsCount,
    extensionStartMonthIso,
    extratoRows,
    extratoTotalDebito,
    extratoTotalCredito,
    extratoTotalCash,
    extratoSumAbsDiffBalance,
    extratoNonCashSum,
    doaPaidCount,
    doaRemainingCount,
    doaRemainingValue,
    doaContractRate,
    doaYieldRefCharged,
    doaYieldRefBase,
    intlTicketsToProject,
    intlTicketsCost,
    intlPerDiemToProject,
    intlPerDiemCost,
    intlTravelTotal,
    adoptedYieldRateMonthly,
    rendimento,
    orcado,
    bolsas: computedBolsas,
    bolsasTotals: {
      approvedTotal: bolsasApprovedTotal,
      executed: bolsasExecutedTotal,
      balance: bolsasBalanceTotal,
      originalProjection: bolsasOriginalProjTotal,
      unusedOriginalBalance: bolsasUnusedTotal,
      activeMonthlyPayroll,
      allWithBalanceMonthlyPayroll,
      diffApprovedVsPdf,
      diffExecutedVsPdfAndExtrato,
      diffBalanceVsPdf,
    },
    rubricas: computedRubricas,
    rubricasTotals: {
      demais: rubDemais,
      imus: rubImus,
      viagens: rubViagens,
      doa: rubDoa,
      totalSpend: rubTotalSpend,
      diffViagensVsParams,
      releasedSavings,
      exoesqueletoSavings: exoRub?.balanceAfterProjection ?? 0,
      sharedPcSavings: sharedPcRub?.balanceAfterProjection ?? 0,
    },
    scenarios: computedScenarios,
    audits,
    allAuditsOk: okAuditsCount === audits.length,
    okAuditsCount,
  };
}
