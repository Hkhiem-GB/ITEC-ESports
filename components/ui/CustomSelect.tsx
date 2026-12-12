'use client'

import { useEffect, useRef, useState } from 'react'

export interface SelectOption<T extends string = string> {
    value: T
    label: string
    dotColor?: string
}

interface CustomSelectProps<T extends string = string> {
    value: T
    options: Array<SelectOption<T>>
    onChange: (value: T) => void
    disabled?: boolean
    placeholder?: string
    compact?: boolean
    ariaLabel?: string
}

export default function CustomSelect<T extends string = string>({
    value,
    options,
    onChange,
    disabled = false,
    placeholder = 'Chọn...',
    compact = false,
    ariaLabel,
}: CustomSelectProps<T>) {
    const [open, setOpen] = useState(false)
    const rootRef = useRef<HTMLDivElement>(null)

    const selected = options.find((opt) => opt.value === value)

    useEffect(() => {
        if (!open) return
        const handleOutside = (e: MouseEvent) => {
            if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
                setOpen(false)
            }
        }
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false)
        }
        document.addEventListener('mousedown', handleOutside)
        document.addEventListener('keydown', handleEscape)
        return () => {
            document.removeEventListener('mousedown', handleOutside)
            document.removeEventListener('keydown', handleEscape)
        }
    }, [open])

    return (
        <div ref={rootRef} className="relative w-full">
            <button
                type="button"
                disabled={disabled}
                aria-label={ariaLabel}
                aria-expanded={open}
                aria-haspopup="listbox"
                onClick={() => !disabled && setOpen((prev) => !prev)}
                className={`w-full flex items-center justify-between gap-2 rounded-lg text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    compact ? 'px-3 py-1.5 text-xs font-semibold' : 'px-3.5 py-2 text-sm'
                }`}
                style={{
                    backgroundColor: 'var(--bg-primary)',
                    border: `1px solid ${open ? 'var(--red)' : 'var(--border-hover)'}`,
                    color: 'var(--text-primary)',
                    boxShadow: open ? '0 0 0 3px var(--red-glow)' : 'none',
                }}
            >
                <span className="flex items-center gap-2 truncate">
                    {selected?.dotColor && (
                        <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: selected.dotColor }}
                        />
                    )}
                    <span className="truncate">{selected?.label ?? placeholder}</span>
                </span>

                <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                    style={{ color: open ? 'var(--red)' : 'var(--text-muted)' }}
                    aria-hidden="true"
                >
                    <polyline points="6 9 12 15 18 9" />
                </svg>
            </button>

            {open && (
                <ul
                    role="listbox"
                    className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl max-h-64 overflow-y-auto py-1.5 shadow-2xl"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-hover)',
                        backdropFilter: 'blur(16px)',
                    }}
                >
                    {options.map((opt) => {
                        const isSelected = opt.value === value
                        return (
                            <li key={opt.value} role="option" aria-selected={isSelected}>
                                <button
                                    type="button"
                                    onClick={() => {
                                        onChange(opt.value)
                                        setOpen(false)
                                    }}
                                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left transition-colors cursor-pointer ${
                                        compact ? 'text-xs' : 'text-sm'
                                    } hover:bg-[var(--bg-secondary)]`}
                                    style={{
                                        backgroundColor: isSelected ? 'var(--red-glow)' : 'transparent',
                                        color: isSelected ? 'var(--red)' : 'var(--text-primary)',
                                        fontWeight: isSelected ? 600 : 400,
                                    }}
                                >
                                    <span className="flex items-center gap-2 truncate">
                                        {opt.dotColor && (
                                            <span
                                                className="w-2 h-2 rounded-full shrink-0"
                                                style={{ backgroundColor: opt.dotColor }}
                                            />
                                        )}
                                        <span className="truncate">{opt.label}</span>
                                    </span>

                                    {isSelected && (
                                        <svg
                                            width="14"
                                            height="14"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            aria-hidden="true"
                                        >
                                            <polyline points="20 6 9 17 4 12" />
                                        </svg>
                                    )}
                                </button>
                            </li>
                        )
                    })}
                </ul>
            )}
        </div>
    )
}
