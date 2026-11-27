const MONTHS_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export function round2(n: number): number {
  const r = Math.round((n + Number.EPSILON) * 100) / 100;
  return Object.is(r, -0) ? 0 : r;
}

export function formatBRL(value: number, showSign = false): string {
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (value < -0.004) return `−R$ ${formatted}`;
  if (showSign && value > 0.004) return `+R$ ${formatted}`;
  return `R$ ${formatted}`;
}

export function formatBRLCompact(value: number): string {
  const sign = value < 0 ? '−' : '';
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return `${sign}R$ ${(abs / 1_000_000).toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}M`;
  }
  if (abs >= 1_000) {
    return `${sign}R$ ${(abs / 1_000).toLocaleString('pt-BR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })}k`;
  }
  return formatBRL(value);
}

export function formatPercent(decimal: number, digits = 2): string {
  return `${(decimal * 100).toLocaleString('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

export function formatNumber(value: number, digits = 2): string {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function parseMonthIso(ym: string): { year: number; month: number } {
  const [yStr, mStr] = ym.split('-');
  return { year: Number(yStr) || 2026, month: Number(mStr) || 1 };
}

export function addMonths(ym: string, offset: number): string {
  const { year, month } = parseMonthIso(ym);
  const total = year * 12 + (month - 1) + offset;
  const ny = Math.floor(total / 12);
  const nm = (total % 12 + 12) % 12 + 1;
  return `${ny}-${String(nm).padStart(2, '0')}`;
}

export function monthsBetweenInclusive(startYm: string, endYm: string): number {
  const s = parseMonthIso(startYm);
  const e = parseMonthIso(endYm);
  return Math.max(1, (e.year - s.year) * 12 + (e.month - s.month) + 1);
}

export function formatMonthShort(ym: string): string {
  if (!ym || !ym.includes('-')) return '—';
  const { year, month } = parseMonthIso(ym);
  const mName = MONTHS_PT[month - 1] ?? '??';
  return `${mName}/${String(year).slice(-2)}`;
}

export function formatMonthLong(ym: string): string {
  if (!ym || !ym.includes('-')) return '—';
  const { year, month } = parseMonthIso(ym);
  const mName = MONTHS_PT[month - 1] ?? '??';
  return `${mName}/${year}`;
}

export function formatDateBR(isoDate: string | null): string {
  if (!isoDate) return '—';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function daysBetweenInclusive(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.slice(0, 10).split('-').map(Number);
  const [ey, em, ed] = endIso.slice(0, 10).split('-').map(Number);
  const sUtc = Date.UTC(sy, sm - 1, sd);
  const eUtc = Date.UTC(ey, em - 1, ed);
  return Math.round((eUtc - sUtc) / 86_400_000) + 1;
}
