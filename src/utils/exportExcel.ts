import * as XLSX from 'xlsx';
import type { ComputedModel, ProjectState } from '../types/model';

export function exportModelToExcel(state: ProjectState, model: ComputedModel): void {
  const wb = XLSX.utils.book_new();

  // 1. Resumo
  const resumoHeader = ['Indicador', ...model.scenarios.map((s) => s.config.name)];
  const resumoRows: (string | number)[][] = [
    ['Projeção Orçamentária — Projeto 8072 FAPDF/FINATEC/TOA nº 382/2025'],
    [
      `Modo ativo: ${state.params.considerFutureYield ? 'Planejamento Pessoal (Com rendimento futuro)' : 'Pedido Oficial FINATEC (Sem rendimento futuro)'}`,
    ],
    [],
    resumoHeader,
    ['Último mês do cenário', ...model.scenarios.map((s) => s.lastMonthLabel)],
    ['Saldo em conta inicial (R$)', ...model.scenarios.map((s) => s.openingAccountBalance)],
    ['(+) Repasses previstos', ...model.scenarios.map((s) => s.totalTransfers)],
    ['(−) Bolsas — período original', ...model.scenarios.map((s) => s.totalBolsasOriginal)],
    ['(−) Bolsas — prorrogação', ...model.scenarios.map((s) => s.totalBolsasExtension)],
    ['(−) DOA contratada', ...model.scenarios.map((s) => s.totalDoaContracted)],
    ['(−) DOA adicional prorrogação', ...model.scenarios.map((s) => s.totalDoaExtension)],
    ['(−) Viagens internacionais', ...model.scenarios.map((s) => s.totalIntlTravel)],
    ['(−) IMUs', ...model.scenarios.map((s) => s.totalImus)],
    ['(−) Demais rubricas pendentes', ...model.scenarios.map((s) => s.totalOtherRubricas)],
    ['(=) Sobra antes do rendimento', ...model.scenarios.map((s) => s.surplusBeforeYield)],
    ['(+) Rendimento líquido projetado', ...model.scenarios.map((s) => s.totalNetYieldNoPc)],
    ['(−) DOA sobre rendimento', ...model.scenarios.map((s) => s.totalDoaOnYieldNoPc)],
    ['(=) Saldo final sem computadores (teto)', ...model.scenarios.map((s) => s.ceilingClosingBalance)],
    ['(−) Rendimento perdido após compra', ...model.scenarios.map((s) => s.lostYieldAfterPc)],
    ['(=) VALOR DISPONÍVEL PARA COMPUTADORES', ...model.scenarios.map((s) => s.availableForComputers)],
    ['Quantidade de computadores que cabem', ...model.scenarios.map((s) => s.computersCount)],
    ['Residual após a compra (R$)', ...model.scenarios.map((s) => s.residualAfterPurchase)],
    ['Autonomia da folha ativa (meses inteiros, sem PCs)', ...model.scenarios.map((s) => s.autonomyMonthsIntNoPc)],
    ['Autonomia da folha ativa (meses inteiros, reservando 4 PCs)', ...model.scenarios.map((s) => s.autonomyMonthsIntWithPlanPcs)],
    ['Situação do cenário', ...model.scenarios.map((s) => s.statusText)],
    [],
    ['CONFERÊNCIAS DE AUDITORIA', 'Diferença (R$)', 'Status'],
    ...model.audits.map((a) => [a.label, a.value, a.status]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(resumoRows), 'Resumo');

  // 2. Parametros
  const paramRows: (string | number)[][] = [
    ['Parâmetro', 'Valor'],
    ['Data-base', state.meta.baseDate],
    ['Data do extrato', state.meta.statementDate],
    ['Primeiro mês projetado', state.meta.firstProjectionMonth],
    ['Último mês original', state.meta.lastOriginalMonth],
    ['Considerar rendimento futuro?', state.params.considerFutureYield ? 'Sim' : 'Não'],
    ['Taxa mensal adotada', model.adoptedYieldRateMonthly],
    ['Pagar DOA contratada restante?', state.params.payRemainingContractedDoa ? 'Sim' : 'Não'],
    ['Cobrar DOA adicional na prorrogação?', state.params.chargeAdditionalDoaOnExtension ? 'Sim' : 'Não'],
    ['DOA adicional mensal (R$)', state.params.additionalDoaMonthly],
    ['DOA sobre rendimento futuro?', state.params.doaOnFutureYield ? 'Sim' : 'Não'],
    ['DOA sobre rendimento acumulado?', state.params.doaOnAccumulatedYield ? 'Sim' : 'Não'],
    ['Alíquota DOA sobre rendimento', state.params.doaYieldRate],
    ['Passagens internacionais totais', state.params.intlTicketsTotal],
    ['Valor por passagem (R$)', state.params.intlTicketUnitPrice],
    ['Diárias internacionais totais', state.params.intlPerDiemTotal],
    ['Diária (US$)', state.params.intlPerDiemUsd],
    ['Cotação dólar (R$/US$)', state.params.usdBrlRate],
    ['Meses p/ diluir rubricas não-bolsa', state.params.nonScholarshipSpreadMonths],
    ['Preço unitário do computador (R$)', state.params.computerUnitPrice],
    ['Mês de compra dos computadores', state.params.computerPurchaseMonth],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(paramRows), 'Parametros');

  // 3. Bolsas
  const bolsasHeader = [
    '#',
    'Bolsista / vaga',
    'Modalidade',
    'Situação',
    'Total aprovado',
    'Executado',
    'Saldo',
    'Valor unitário atual',
    'Mês início',
    'Meses original',
    'Projeção original',
    ...model.scenarios.map((s) => `Meses ${s.config.name}`),
    'Observação',
  ];
  const bolsasRows = [
    bolsasHeader,
    ...model.bolsas.map((b) => [
      b.order,
      b.name,
      b.modality,
      b.status,
      b.approvedTotal,
      b.executed,
      b.balance,
      b.currentUnitValue,
      b.startMonth,
      b.originalMonths,
      b.originalProjection,
      ...model.scenarios.map((s) => b.extensionMonths[s.config.id] ?? 0),
      b.note,
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(bolsasRows), 'Bolsas');

  // 4. Rubricas
  const rubRows = [
    ['Rubrica', 'Item', 'Categoria', 'Aprovado', 'Executado', 'Saldo', 'Valor a gastar', 'Saldo após projeção', 'Observação'],
    ...model.rubricas.map((r) => [
      r.rubrica,
      r.item,
      r.category,
      r.approvedTotal,
      r.executed,
      r.balance,
      r.effectiveSpend,
      r.balanceAfterProjection,
      r.note,
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rubRows), 'Rubricas');

  // 5. Scenarios monthly flows
  for (const sc of model.scenarios) {
    const flowRows = [
      [
        'Mês #',
        'Competência',
        'Fase',
        'Saldo inicial (s/ PC)',
        'Repasses',
        'Bolsas',
        'DOA contratada',
        'DOA prorrogação',
        'Viagens int.',
        'IMUs',
        'Demais rubricas',
        'Total saídas',
        'Rendimento (s/ PC)',
        'DOA rend. (s/ PC)',
        'Saldo final (s/ PC)',
        'Compra PCs',
        'Saldo final (c/ PC)',
      ],
      ...sc.monthlyFlow.map((m) => [
        m.monthIndex,
        m.monthLabel,
        m.phase,
        m.openingBalanceNoPc,
        m.transfers,
        m.bolsas,
        m.doaContracted,
        m.doaExtension,
        m.intlTravel,
        m.imus,
        m.otherRubricas,
        m.totalOutflows,
        m.netYieldNoPc,
        m.doaOnYieldNoPc,
        m.closingBalanceNoPc,
        m.pcPurchase,
        m.closingBalanceWithPc,
      ]),
    ];
    const safeName = `Cenario_${sc.config.id}`.slice(0, 31);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(flowRows), safeName);
  }

  // 6. Rendimento & Extrato
  const rendRows = [
    ['Competência', 'Início', 'Fim', 'Dias', 'Bruto', 'IRRF', 'IOF', 'Líquido', 'Saldo médio diário', 'Taxa mensal eq.'],
    ...model.rendimento.rows.map((r) => [
      r.competence,
      r.startDate,
      r.endDate,
      r.days,
      r.grossYield,
      r.irrf,
      r.iof,
      r.netYield,
      r.avgDailyBalance,
      r.monthlyNetRateEq,
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rendRows), 'Rendimento');

  const extRows = [
    ['Rubrica', 'Data Lan.', 'Data Pag.', 'Nº Doc', 'Tipo', 'Histórico', 'Débito', 'Crédito', 'Movimenta caixa?', 'Valor caixa'],
    ...model.extratoRows.map((e) => [
      e.rubrica,
      e.dataLan,
      e.dataPag,
      e.docNum,
      e.tipo,
      e.historico,
      e.debito,
      e.credito,
      e.movesCash ? 'Sim' : 'Não',
      e.cashValue,
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(extRows), 'Extrato');

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `projecao-fapdf-8072-${stamp}.xlsx`);
}
