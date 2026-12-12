'use client'

import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useState,
    type CSSProperties,
    type ReactNode,
} from 'react'

type ToastVariant = 'success' | 'error' | 'info'

interface ToastItem {
    id: string
    title: string
    description?: string
    variant: ToastVariant
    leaving?: boolean
}

interface ToastContextValue {
    showToast: (opts: { title: string; description?: string; variant?: ToastVariant }) => void
    success: (title: string, description?: string) => void
    error: (title: string, description?: string) => void
    info: (title: string, description?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const VARIANT_STYLES: Record<ToastVariant, { accent: string; glow: string }> = {
    success: {
        accent: '#EF4444',
        glow: 'rgba(239, 68, 68, 0.38)',
    },
    error: {
        accent: '#EF4444',
        glow: 'rgba(239, 68, 68, 0.45)',
    },
    info: {
        accent: '#EF4444',
        glow: 'rgba(239, 68, 68, 0.35)',
    },
}

const LIGHTNING_ARCS = [
    { d: 'M 22 4 L 46 1 L 58 7 L 82 2 L 106 6 L 128 3', anim: 'toast-arc-1' },
    { d: 'M 210 5 L 236 1 L 252 7 L 278 2 L 304 6 L 336 3', anim: 'toast-arc-2' },
    { d: 'M 355 12 L 359 28 L 353 42 L 359 58 L 355 76', anim: 'toast-arc-3' },
    { d: 'M 332 84 L 306 87 L 288 81 L 260 86 L 236 82 L 210 85', anim: 'toast-arc-4' },
    { d: 'M 145 84 L 118 87 L 98 81 L 72 86 L 46 82 L 22 85', anim: 'toast-arc-1' },
    { d: 'M 5 74 L 1 56 L 7 40 L 1 24 L 5 12', anim: 'toast-arc-2' },
]

function StatusIcon({ variant }: { variant: ToastVariant }) {
    if (variant === 'success') {
        return (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12" />
            </svg>
        )
    }
    if (variant === 'error') {
        return (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
        )
    }
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
    )
}

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([])

    const dismiss = useCallback((id: string) => {
        setToasts((prev) =>
            prev.map((item) => (item.id === id ? { ...item, leaving: true } : item))
        )
        setTimeout(() => {
            setToasts((prev) => prev.filter((item) => item.id !== id))
        }, 320)
    }, [])

    const showToast = useCallback(
        ({
            title,
            description,
            variant = 'info',
        }: {
            title: string
            description?: string
            variant?: ToastVariant
        }) => {
            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
            setToasts((prev) => [...prev.slice(-4), { id, title, description, variant }])
            setTimeout(() => dismiss(id), 3800)
        },
        [dismiss]
    )

    const value = useMemo<ToastContextValue>(
        () => ({
            showToast,
            success: (title, description) => showToast({ title, description, variant: 'success' }),
            error: (title, description) => showToast({ title, description, variant: 'error' }),
            info: (title, description) => showToast({ title, description, variant: 'info' }),
        }),
        [showToast]
    )

    return (
        <ToastContext.Provider value={value}>
            {children}

            {/* ── Toast Container ở góc phải ── */}
            <div
                className="fixed top-5 right-5 z-[100] flex flex-col gap-3 w-[calc(100vw-2.5rem)] max-w-sm pointer-events-none"
                aria-live="polite"
            >
                {toasts.map((toast) => {
                    const meta = VARIANT_STYLES[toast.variant]
                    const vars = {
                        '--toast-accent': meta.accent,
                        '--toast-glow': meta.glow,
                    } as CSSProperties

                    return (
                        <div
                            key={toast.id}
                            role="status"
                            style={vars}
                            className={`pointer-events-auto rounded-xl px-4 py-3.5 toast-lightning ${
                                toast.leaving ? 'toast-exit' : 'toast-enter'
                            }`}
                        >
                            {/* Các tia sét (electric arcs) nhấp nháy chạy quanh viền thông báo */}
                            <svg
                                className="pointer-events-none absolute -inset-[4px] w-[calc(100%+8px)] h-[calc(100%+8px)] overflow-visible"
                                viewBox="0 0 360 88"
                                preserveAspectRatio="none"
                                aria-hidden="true"
                            >
                                {LIGHTNING_ARCS.map((arc, idx) => (
                                    <g
                                        key={idx}
                                        style={{ filter: `drop-shadow(0 0 6px ${meta.accent})` }}
                                    >
                                        <path
                                            d={arc.d}
                                            fill="none"
                                            stroke={meta.accent}
                                            strokeWidth="3"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            vectorEffect="non-scaling-stroke"
                                            className={arc.anim}
                                        />
                                        <path
                                            d={arc.d}
                                            fill="none"
                                            stroke="#FFFFFF"
                                            strokeWidth="1.2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            vectorEffect="non-scaling-stroke"
                                            className={arc.anim}
                                        />
                                    </g>
                                ))}
                            </svg>

                            <div className="relative flex items-start gap-3">
                                <span
                                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                                    style={{
                                        backgroundColor: `${meta.accent}22`,
                                        color: meta.accent,
                                        border: `1px solid ${meta.accent}55`,
                                    }}
                                    aria-hidden="true"
                                >
                                    <StatusIcon variant={toast.variant} />
                                </span>

                                <div className="flex-1 min-w-0">
                                    <div
                                        className="font-display font-bold text-sm uppercase tracking-wide"
                                        style={{ color: 'var(--text-primary)' }}
                                    >
                                        {toast.title}
                                    </div>
                                    {toast.description && (
                                        <p
                                            className="text-xs mt-0.5 leading-relaxed"
                                            style={{ color: 'var(--text-secondary)' }}
                                        >
                                            {toast.description}
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => dismiss(toast.id)}
                                    aria-label="Đóng thông báo"
                                    className="text-xs px-1.5 py-0.5 rounded cursor-pointer opacity-70 hover:opacity-100"
                                    style={{ color: 'var(--text-secondary)' }}
                                >
                                    ✕
                                </button>
                            </div>
                        </div>
                    )
                })}
            </div>
        </ToastContext.Provider>
    )
}

export function useToast(): ToastContextValue {
    const ctx = useContext(ToastContext)
    if (!ctx) {
        throw new Error('useToast phải được dùng bên trong ToastProvider')
    }
    return ctx
}
