# Projeção Orçamentária — Projeto 8072 (FAPDF / FINATEC)

Aplicação web interativa que modela a execução orçamentária e financeira do **Projeto 8072 FAPDF/FINATEC/TOA nº 382/2025** (*Centro de Tecnologias de Reabilitação Neuromotora* — UnB / FINATEC / FAPDF), baseada integralmente na planilha `projecao-fapdf`.

## Recursos

- **Alternância em 1 clique** entre **Pedido Oficial FINATEC** (sem rendimento futuro) e **Planejamento Pessoal** (com composição mensal de rendimentos líquidos).
- **Cenários `+12 meses` e `+18 meses`** (além da possibilidade de criar cenários livres com duração editável), com motor de cálculo em duas passagens (sem e com compra de computadores) e desconto temporal do rendimento perdido após a compra.
- **Quase tudo editável em tempo real:**
  - **Parâmetros:** taxa mensal líquida (período completo, sem IOF ou personalizada), todas as regras de DOA (contratada, prorrogação e sobre rendimento), viagens internacionais (passagens, diárias, dólar), repasses futuros, diluição de rubricas não-bolsa e preço/mês de compra dos computadores.
  - **Bolsas:** nome, modalidade, situação, valor unitário, mês de início, meses originais, meses adicionais na prorrogação (`+12m` / `+18m`), criação de novas bolsas por remanejamento e exclusão.
  - **Rubricas:** edição de valores a gastar, categorias de fluxo, desvinculação manual de fórmulas e adição/remoção de itens.
  - **Base Histórica (com trava de segurança):** desbloqueie para editar `Orcado_x_Executado` (incluindo rendimento acumulado), lançamentos do `Extrato` (201 registros) e `Notas`.
- **16 Conferências Automáticas de Auditoria** em tempo real.
- **Gráficos interativos** de fluxo de caixa mensal, composição de saídas e rendimento histórico.
- **Persistência e exportação:** salvamento automático no navegador (`localStorage`), backup/restauração `.json`, exportação para **Excel (`.xlsx`)** e modo impressão/PDF.

## Desenvolvimento local

```bash
npm install
npm run dev
```

## Testes e Build

```bash
npm test
npm run build
```
