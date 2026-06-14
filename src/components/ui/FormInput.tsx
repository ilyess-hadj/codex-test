'use client';

import clsx from 'clsx';

interface FormInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  multiline?: boolean;
  rows?: number;
  className?: string;
}

export default function FormInput({
  label,
  value,
  onChange,
  type,
  required,
  multiline,
  rows = 4,
  className,
}: FormInputProps) {
  const inputClass = clsx(
    'mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2',
    className,
  );

  return (
    <label className="block text-sm">
      {label}
      {multiline ? (
        <textarea
          className={inputClass}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
        />
      ) : (
        <input
          className={inputClass}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
        />
      )}
    </label>
  );
}
