"use client";

import React from "react";
import { CustomSelect, type CustomSelectOption } from "./CustomSelect";

export interface SelectProps {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  id?: string;
  className?: string;
  value?: string;
  required?: boolean;
  disabled?: boolean;
  onChange?: (event: { target: { value: string } }) => void;
  children?: React.ReactNode;
}

export function Select({
  className,
  label,
  error,
  hint,
  id,
  value = "",
  required,
  disabled,
  onChange,
  children,
}: SelectProps) {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, "-");

  const options: CustomSelectOption[] = [];
  React.Children.forEach(children, (child) => {
    if (React.isValidElement<{ value?: string; children?: React.ReactNode }>(child) && child.type === "option") {
      const val = typeof child.props.value === "string" ? child.props.value : String(child.props.children ?? "");
      const text = typeof child.props.children === "string" ? child.props.children : String(child.props.children ?? val);
      options.push({ value: val, label: text });
    }
  });

  return (
    <div className="w-full space-y-1.5 text-left flex flex-col justify-end">
      {label && (
        <label
          htmlFor={selectId}
          className="text-xs font-semibold uppercase tracking-wider text-[#627D98] flex items-center min-h-[20px] leading-tight"
        >
          <span>{label}</span>
          {required && <span className="text-[#F4511E] ml-1 shrink-0">*</span>}
        </label>
      )}
      <CustomSelect
        id={selectId}
        value={value}
        options={options}
        disabled={disabled}
        ariaLabel={label}
        variant="field"
        className={className}
        onChange={(nextValue) => onChange?.({ target: { value: nextValue } })}
      />
      {hint && !error && <p className="text-xs text-[#8898AA]">{hint}</p>}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
