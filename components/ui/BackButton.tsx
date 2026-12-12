'use client'

import { useRouter } from 'next/navigation'

interface BackButtonProps {
    fallbackHref?: string
    label?: string
}

/** Nút quay lại trang trước với đường dẫn dự phòng nếu mở trực tiếp tab mới. */
export default function BackButton({
    fallbackHref = '/',
    label = 'Quay lại',
}: BackButtonProps) {
    const router = useRouter()

    const handleBack = () => {
        if (typeof window !== 'undefined' && window.history.length > 1) {
            router.back()
        } else {
            router.push(fallbackHref)
        }
    }

    return (
        <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-display font-bold text-xs uppercase tracking-wider cursor-pointer transition-all hover:border-[var(--red)] hover:text-[var(--red)]"
            style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border)',
                color: 'var(--text-primary)',
            }}
        >
            <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
            </svg>
            {label}
        </button>
    )
}
