'use client'

import { useEffect, useRef, useState } from 'react'

interface UseScrollRevealOptions {
    /** 0–1: tỉ lệ element hiện trong viewport thì trigger (default 0.15) */
    threshold?: number
    /** Chỉ trigger một lần rồi unobserve (default true) */
    once?: boolean
    /** Delay trước khi set visible (ms, default 0) */
    delay?: number
}

interface UseScrollRevealReturn {
    ref: React.RefObject<HTMLDivElement | null>
    isVisible: boolean
}

/**
 * Hook theo dõi element có xuất hiện trong viewport không.
 * Dùng để trigger CSS animation khi scroll tới.
 *
 * @example
 * const { ref, isVisible } = useScrollReveal({ threshold: 0.2 })
 * <div ref={ref} className={isVisible ? 'opacity-100' : 'opacity-0'}>...</div>
 */
export function useScrollReveal({
                                    threshold = 0.15,
                                    once = true,
                                    delay = 0,
                                }: UseScrollRevealOptions = {}): UseScrollRevealReturn {
    const ref = useRef<HTMLDivElement>(null)
    const [isVisible, setIsVisible] = useState(false)

    useEffect(() => {
        const el = ref.current
        if (!el) return

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    if (delay > 0) {
                        const timer = setTimeout(() => setIsVisible(true), delay)
                        if (once) observer.unobserve(el)
                        return () => clearTimeout(timer)
                    }
                    setIsVisible(true)
                    if (once) observer.unobserve(el)
                } else if (!once) {
                    setIsVisible(false)
                }
            },
            { threshold }
        )

        observer.observe(el)
        return () => observer.disconnect()
    }, [threshold, once, delay])

    return { ref, isVisible }
}