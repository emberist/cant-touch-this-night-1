"use client";

import { useEffect, useRef, useState } from "react";

export interface AutocompleteOption {
  label: string;
  value: string;
}

interface AutocompleteDropdownProps {
  options: AutocompleteOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  allowEmpty?: boolean;
  className?: string;
}

export default function AutocompleteDropdown({
  options,
  value,
  onChange,
  placeholder = "Select…",
  allowEmpty = false,
  className,
}: AutocompleteDropdownProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [filterText, setFilterText] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Derive the display label from the currently selected value
  const selectedLabel = options.find((opt) => opt.value === value)?.label ?? "";

  // Build the filtered options list including the empty/reset option when allowEmpty is true
  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(filterText.toLowerCase()),
  );

  // Click-outside detection: close the dropdown when clicking outside the container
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
    setIsOpen(true);
    setFilterText("");
    setHighlightedIndex(-1);
  }

  function closeDropdown(): void {
    setIsOpen(false);
    setFilterText("");
    setHighlightedIndex(-1);
  }

  function selectOption(optionValue: string): void {
    onChange(optionValue);
    closeDropdown();
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>): void {
    setFilterText(e.target.value);
    setHighlightedIndex(-1);
    if (!isOpen) {
      setIsOpen(true);
    }
  }

  function handleInputFocus(): void {
    if (!isOpen) {
      openDropdown();
    }
  }

  // Total options including the empty option when allowEmpty is set
  // The empty option is always shown first when allowEmpty is true and
  // is included regardless of the filter text
  const totalOptions = allowEmpty
    ? filteredOptions.length + 1
    : filteredOptions.length;

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>): void {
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
        prev < totalOptions - 1 ? prev + 1 : prev,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIndex === -1) return;

      if (allowEmpty && highlightedIndex === 0) {
        selectOption("");
      } else {
        const adjustedIndex = allowEmpty
          ? highlightedIndex - 1
          : highlightedIndex;
        const opt = filteredOptions[adjustedIndex];
        if (opt !== undefined) {
          selectOption(opt.value);
        }
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeDropdown();
    }
  }

  const baseInputClass =
    "text-sm border border-zinc-200 dark:border-zinc-700 rounded-md px-3 py-1.5 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500";

  return (
    <div
      ref={containerRef}
      className={`relative${className !== undefined ? ` ${className}` : ""}`}
      data-autocomplete="true"
    >
      <input
        ref={inputRef}
        type="text"
        className={`${baseInputClass} w-full`}
        value={isOpen ? filterText : selectedLabel}
        placeholder={placeholder}
        onChange={handleInputChange}
        onFocus={handleInputFocus}
        onKeyDown={handleKeyDown}
        autoComplete="off"
      />

      {isOpen && (
        <div
          className="absolute z-50 top-full left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 shadow-lg"
          role="listbox"
        >
          {/* Empty / reset option */}
          {allowEmpty && (
            <button
              type="button"
              role="option"
              aria-selected={value === ""}
              tabIndex={-1}
              className={`w-full text-left px-3 py-2 cursor-pointer text-sm text-zinc-500 dark:text-zinc-400 italic ${
                highlightedIndex === 0
                  ? "bg-zinc-100 dark:bg-zinc-700"
                  : "hover:bg-zinc-50 dark:hover:bg-zinc-700"
              }`}
              onMouseDown={(e) => {
                e.preventDefault();
                selectOption("");
              }}
              onMouseEnter={() => setHighlightedIndex(0)}
            >
              {placeholder}
            </button>
          )}

          {/* Filtered options */}
          {filteredOptions.length === 0 && !allowEmpty && (
            <div className="px-3 py-2 text-sm text-zinc-400 dark:text-zinc-500 italic">
              No options match
            </div>
          )}

          {filteredOptions.map((opt, idx) => {
            const absoluteIndex = allowEmpty ? idx + 1 : idx;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={opt.value === value}
                tabIndex={-1}
                className={`w-full text-left px-3 py-2 cursor-pointer text-sm text-zinc-900 dark:text-zinc-100 ${
                  highlightedIndex === absoluteIndex
                    ? "bg-zinc-100 dark:bg-zinc-800"
                    : "hover:bg-zinc-50 dark:hover:bg-zinc-700"
                }`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectOption(opt.value);
                }}
                onMouseEnter={() => setHighlightedIndex(absoluteIndex)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
