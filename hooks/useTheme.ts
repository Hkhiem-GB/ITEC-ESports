'use client'

import { useTheme as useNextTheme } from 'next-themes'
import { useSyncExternalStore } from 'react'

const emptySubscribe = () => () => {}

type Theme = 'light' | 'dark'

interface UseThemeReturn {
    /** Theme hiện tại ('light' | 'dark') */
    theme: Theme
    /** Toggle giữa light và dark */
    toggleTheme: () => void
    /** Set theme cụ thể */
    setTheme: (theme: Theme) => void
    /** Đã mount chưa — dùng để tránh hydration mismatch */
    mounted: boolean
    /** Có đang là dark mode không (shorthand) */
    isDark: boolean
}

/**
 * Hook theme với mounted guard chống hydration mismatch.
 * Wrap next-themes để cung cấp API tiện hơn.
 *
 * @example
 * const { isDark, toggleTheme, mounted } = useTheme()
 * if (!mounted) return null  // tránh flicker
 * return <button onClick={toggleTheme}>{isDark ? '☀️' : '🌙'}</button>
 */
export function useTheme(): UseThemeReturn {
    const { setTheme: nextSetTheme, resolvedTheme } = useNextTheme()
    const mounted = useSyncExternalStore(
        emptySubscribe,
        () => true,
        () => false
    )

    // resolvedTheme luôn có giá trị cụ thể (không bao giờ 'system')
    const currentTheme: Theme = (resolvedTheme as Theme) ?? 'dark'
    const isDark = currentTheme === 'dark'

    const toggleTheme = () => {
        nextSetTheme(isDark ? 'light' : 'dark')
    }

    const setTheme = (t: Theme) => {
        nextSetTheme(t)
    }

    return {
        theme: currentTheme,
        toggleTheme,
        setTheme,
        mounted,
        isDark,
    }
}