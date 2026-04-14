"use client";

import { useEffect, useRef, useState } from "react";
import type { AutocompleteOption } from "./autocomplete-dropdown";

interface MultiAutocompleteDropdownProps {
  options: AutocompleteOption[];
  values: string[];
  onChange: (values: string[]) => void;
  max?: number;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export default function MultiAutocompleteDropdown({
  options,
  values,
  onChange,
  max,
  placeholder = "Select…",
  className,
  disabled = false,
}: MultiAutocompleteDropdownProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [filterText, setFilterText] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isMaxReached = max !== undefined && values.length >= max;

  // Unselected options filtered by the current input text
  const filteredOptions = options.filter(
    (opt) =>
      !values.includes(opt.value) &&
      opt.label.toLowerCase().includes(filterText.toLowerCase()),
  );

  // Click-outside detection
  useEffect(() => {
    function handleMouseDown(event: MouseEvent): void {
      if (
        containerRef.current !== null &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setFilterText("");
        setHighlightedIndex(-1);
      }
    }
    document.addEventListener("mousedown", handleMouseDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, []);

  function openDropdown(): void {
    if (disabled || isMaxReached) return;
    setIsOpen(true);
    setFilterText("");
    setHighlightedIndex(-1);
  }

  function closeDropdown(): void {
    setIsOpen(false);
    setFilterText("");
    setHighlightedIndex(-1);
  }

  function addValue(optionValue: string): void {
    if (isMaxReached) return;
    onChange([...values, optionValue]);
    setFilterText("");
    setHighlightedIndex(-1);
    // Keep dropdown open so user can add more
    inputRef.current?.focus();
  }

  function removeValue(optionValue: string): void {
    onChange(values.filter((v) => v !== optionValue));
  }

  function removeLastValue(): void {
    if (values.length > 0) {
      onChange(values.slice(0, -1));
    }
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>): void {
    setFilterText(e.target.value);
    setHighlightedIndex(-1);
    if (!isOpen) {
      setIsOpen(true);
    }
  }

  function handleInputFocus(): void {
    if (!isOpen && !isMaxReached && !disabled) {
      openDropdown();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>): void {
    if (e.key === "Backspace" && filterText === "") {
      e.preventDefault();
      removeLastValue();
      return;
    }

    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "Enter") {
        openDropdown();
        return;
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < filteredOptions.length - 1 ? prev + 1 : prev,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIndex >= 0) {
        const opt = filteredOptions[highlightedIndex];
        if (opt !== undefined) {
          addValue(opt.value);
        }
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeDropdown();
    }
  }

  const baseInputClass =
    "text-sm border-0 outline-none bg-transparent text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 flex-1 min-w-[80px]";

  const containerClass = `relative${className !== undefined ? ` ${className}` : ""}`;

  return (
    <div
      ref={containerRef}
      className={containerClass}
      data-testid="multi-event-selector"
    >
      {/* Input area with chips */}
      <div
        className={`flex flex-wrap gap-1.5 items-center border rounded-md px-2.5 py-1.5 min-h-[34px] bg-white dark:bg-zinc-800 focus-within:ring-2 focus-within:ring-zinc-400 dark:focus-within:ring-zinc-500 ${
          disabled
            ? "opacity-50 cursor-not-allowed border-zinc-200 dark:border-zinc-700"
            : "border-zinc-200 dark:border-zinc-700 cursor-text"
        }`}
      >
        {/* Selected value chips */}
        {values.map((val) => {
          const label = options.find((o) => o.value === val)?.label ?? val;
          return (
            <span
              key={val}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-zinc-100 dark:bg-zinc-700 text-zinc-800 dark:text-zinc-200 chip"
            >
              {label}
              <button
                type="button"
                aria-label={`remove ${label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  removeValue(val);
                }}
                className="text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 leading-none"
              >
                ×
              </button>
            </span>
          );
        })}

        {/* Text input — hidden when max is reached */}
        {!isMaxReached && !disabled && (
          <input
            ref={inputRef}
            type="text"
            className={baseInputClass}
            value={filterText}
            placeholder={values.length === 0 ? placeholder : ""}
            onChange={handleInputChange}
            onFocus={handleInputFocus}
            onKeyDown={handleKeyDown}
            autoComplete="off"
          />
        )}

        {/* Max reached hint */}
        {isMaxReached && (
          <span className="text-xs text-zinc-400 dark:text-zinc-500 italic ml-1">
            max reached ({max})
          </span>
        )}
      </div>

      {/* Dropdown list */}
      {isOpen && !isMaxReached && filteredOptions.length > 0 && (
        <div
          className="absolute z-50 top-full left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 shadow-lg"
          role="listbox"
        >
          {filteredOptions.map((opt, idx) => (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={false}
              tabIndex={-1}
              className={`w-full text-left px-3 py-2 cursor-pointer text-sm text-zinc-900 dark:text-zinc-100 ${
                highlightedIndex === idx
                  ? "bg-zinc-100 dark:bg-zinc-700"
                  : "hover:bg-zinc-50 dark:hover:bg-zinc-700"
              }`}
              onMouseDown={(e) => {
                e.preventDefault();
                addValue(opt.value);
              }}
              onMouseEnter={() => setHighlightedIndex(idx)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {/* Empty filtered state */}
      {isOpen && !isMaxReached && filteredOptions.length === 0 && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 shadow-lg px-3 py-2 text-sm text-zinc-400 dark:text-zinc-500 italic">
          {options.filter((o) => !values.includes(o.value)).length === 0
            ? "All options selected"
            : "No options match"}
        </div>
      )}
    </div>
  );
}
