import React, { useEffect, useState } from 'react';

interface NumberInputProps {
  value: number;
  onChange: (val: number) => void;
  step?: number;
  min?: number;
  max?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  disabled?: boolean;
  className?: string;
  highlightEditable?: boolean;
  ariaLabel?: string;
}

export const EditableNumber: React.FC<NumberInputProps> = ({
  value,
  onChange,
  step = 1,
  min,
  max,
  prefix,
  suffix,
  decimals = 2,
  disabled = false,
  className = '',
  highlightEditable = true,
  ariaLabel,
}) => {
  const [focused, setFocused] = useState(false);
  const [text, setText] = useState('');

  useEffect(() => {
    if (!focused) {
      setText(
        Number.isFinite(value)
          ? decimals === 0
            ? String(Math.round(value))
            : Number(value.toFixed(decimals)).toString()
          : '0'
      );
    }
  }, [value, focused, decimals]);

  const commit = (raw: string) => {
    const normalized = raw.replace(/\s+/g, '').replace(',', '.');
    const parsed = parseFloat(normalized);
    if (!Number.isFinite(parsed)) {
      setText(String(value));
      return;
    }
    let clamped = parsed;
    if (min !== undefined && clamped < min) clamped = min;
    if (max !== undefined && clamped > max) clamped = max;
    onChange(clamped);
  };

  return (
    <div
      className={`inline-flex items-center rounded-md border transition-colors ${
        disabled
          ? 'border-slate-200 bg-slate-100 text-slate-500'
          : highlightEditable
            ? 'border-amber-300 bg-amber-50/75 text-blue-700 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-200'
            : 'border-slate-300 bg-white text-slate-900 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-200'
      } ${className}`}
    >
      {prefix && (
        <span className="pl-2 pr-0.5 text-xs font-medium text-slate-500 select-none">
          {prefix}
        </span>
      )}
      <input
        type="number"
        step={step}
        min={min}
        max={max}
        disabled={disabled}
        aria-label={ariaLabel}
        value={focused ? text : Number.isFinite(value) ? Number(value.toFixed(decimals)) : 0}
        onFocus={(e) => {
          setFocused(true);
          setText(String(Number(value.toFixed(decimals))));
          e.target.select();
        }}
        onChange={(e) => {
          setText(e.target.value);
          const n = parseFloat(e.target.value.replace(',', '.'));
          if (Number.isFinite(n)) {
            let clamped = n;
            if (min !== undefined && clamped < min) clamped = min;
            if (max !== undefined && clamped > max) clamped = max;
            onChange(clamped);
          }
        }}
        onBlur={() => {
          setFocused(false);
          commit(text);
        }}
        className="font-mono-num w-full bg-transparent px-2 py-1 text-right text-sm font-medium outline-none disabled:cursor-not-allowed [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      {suffix && (
        <span className="pl-0.5 pr-2 text-xs font-medium text-slate-500 select-none">
          {suffix}
        </span>
      )}
    </div>
  );
};

interface TogglePillProps {
  checked: boolean;
  onChange: (val: boolean) => void;
  labelTrue?: string;
  labelFalse?: string;
  disabled?: boolean;
}

export const TogglePill: React.FC<TogglePillProps> = ({
  checked,
  onChange,
  labelTrue = 'Sim',
  labelFalse = 'Não',
  disabled = false,
}) => {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
      } ${
        checked
          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
          : 'border-slate-300 bg-slate-100 text-slate-600 hover:bg-slate-200'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${checked ? 'bg-emerald-500' : 'bg-slate-400'}`}
      />
      {checked ? labelTrue : labelFalse}
    </button>
  );
};
