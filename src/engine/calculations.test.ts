import { describe, expect, it } from 'vitest';
import { INITIAL_PROJECT_STATE } from '../data/seedData';
import { computeModel } from './calculations';

describe('Financial Calculation Engine — Exact Parity with Google Sheet projecao-fapdf', () => {
  it('reproduces all historical reconciliations and weighted yield rates accurately', () => {
    const m = computeModel(INITIAL_PROJECT_STATE);

    // Rendimento historical rates
    expect(m.rendimento.totalDays).toBe(275);
    expect(m.rendimento.totalGross).toBeCloseTo(111840.76, 2);
    expect(m.rendimento.totalIrrf).toBeCloseTo(-23580.99, 2);
    expect(m.rendimento.totalIof).toBeCloseTo(-7036.17, 2);
    expect(m.rendimento.totalNet).toBeCloseTo(81223.6, 2);
    expect(m.rendimento.monthlyNetRateFull).toBeCloseTo(0.004058472912, 9);
    expect(m.rendimento.monthlyNetRateNoIof).toBeCloseTo(0.004804165577, 9);

    // Account balance & unincorporated yield
    expect(m.orcado.accountBalanceFormula).toBeCloseTo(1583534.47, 2);
    expect(m.orcado.unincorporatedYield).toBeCloseTo(98974.68, 2);
    expect(m.orcado.reconciliationDiff).toBe(0);
    expect(m.orcado.exoesqueletoSavings).toBeCloseTo(367441.15, 2);

    // Bolsas & Rubricas totals
    expect(m.bolsasTotals.approvedTotal).toBeCloseTo(955600, 2);
    expect(m.bolsasTotals.executed).toBeCloseTo(460200, 2);
    expect(m.bolsasTotals.balance).toBeCloseTo(495400, 2);
    expect(m.bolsasTotals.originalProjection).toBeCloseTo(419400, 2);
    expect(m.bolsasTotals.activeMonthlyPayroll).toBeCloseTo(47300, 2);
    expect(m.bolsasTotals.allWithBalanceMonthlyPayroll).toBeCloseTo(58400, 2);

    // Viagens: 4 passagens (40.000) + 28 diárias (62.160) = 102.160
    // Demais rubricas inclui 60.000 de PCs diários + 18.000 PC compartilhado + 6.500 RA + 5.000 Livros + 5.000 Software = 437.200,72
    expect(m.rubricasTotals.viagens).toBeCloseTo(102160, 2);
    expect(m.rubricasTotals.demais).toBeCloseTo(437200.72, 2);
    expect(m.rubricasTotals.imus).toBeCloseTo(36860.92, 2);
    expect(m.rubricasTotals.doa).toBeCloseTo(169866.63, 2);
  });

  it('reproduces Cenario_12m in FINATEC mode (sem rendimento futuro) balanced to R$ 0,00 (Profs 10m, Laryssa 6m, PC comp. mantido, Livros+Software 10k, residual em IMUs)', () => {
    const m = computeModel(INITIAL_PROJECT_STATE);
    expect(m.scenarios).toHaveLength(2);

    const s12 = m.scenarios[0];
    expect(s12.config.id).toBe('12m');
    expect(s12.horizonMonths).toBe(20);
    expect(s12.totalBolsasOriginal).toBeCloseTo(419400, 2);
    expect(s12.totalBolsasExtension).toBeCloseTo(403200, 2);
    expect(s12.totalNetYieldNoPc).toBe(0);
    expect(s12.totalDoaOnYieldNoPc).toBeCloseTo(14846.202, 3);
    expect(s12.ceilingClosingBalance).toBeCloseTo(0, 2);
    expect(s12.sumExtensionMonths).toBe(88);
    expect(s12.checkFlowNoPcVsCeiling).toBe(0);
    expect(s12.checkFlowWithPcVsCapResidual).toBe(0);
    expect(s12.isViable).toBe(true);
  });

  it('reproduces Cenario_12m in Planejamento Pessoal mode (com rendimento futuro) stays viable', () => {
    const personalState = {
      ...INITIAL_PROJECT_STATE,
      params: {
        ...INITIAL_PROJECT_STATE.params,
        considerFutureYield: true,
      },
    };
    const m = computeModel(personalState);
    const s12 = m.scenarios[0];

    expect(s12.effectiveNetMonthlyRate).toBeCloseTo(0.003449701975, 9);
    expect(s12.totalNetYieldNoPc).toBeGreaterThan(40000);
    expect(s12.ceilingClosingBalance).toBeGreaterThan(30000);
    expect(s12.isViable).toBe(true);
    expect(s12.checkFlowNoPcVsCeiling).toBe(0);
    expect(s12.checkFlowWithPcVsCapResidual).toBe(0);
  });

  it('produces exactly 13 OK and 3 intentional VERIFICAR (R$ 54.776,40) in the 16 audits', () => {
    const m = computeModel(INITIAL_PROJECT_STATE);
    expect(m.audits).toHaveLength(16);
    expect(m.okAuditsCount).toBe(13);

    const verificar = m.audits.filter((a) => a.status === 'VERIFICAR');
    expect(verificar).toHaveLength(3);
    for (const v of verificar) {
      expect(v.value).toBeCloseTo(54776.4, 2);
    }
  });
});
