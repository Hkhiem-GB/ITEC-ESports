'use client'

import { useEffect, useState, useCallback, useRef } from 'react'

interface UseHeaderScrollReturn {
    /** Header có đang visible không (ẩn khi scroll xuống, hiện khi scroll lên) */
    visible: boolean
    /** Đã scroll qua threshold (dùng để thêm backdrop blur / shadow) */
    scrolled: boolean
    /** Vị trí Y hiện tại */
    scrollY: number
}

/**
 * Hook điều khiển header ẩn/hiện khi cuộn trang.
 * - Scroll xuống → ẩn header (sau khi qua `hideThreshold`)
 * - Scroll lên   → hiện header ngay lập tức
 * - Ở đầu trang  → luôn hiện header (transparent)
 *
 * @param hideThreshold  Vị trí Y tối thiểu để bắt đầu ẩn header (default 80px)
 * @param scrolledAt     Vị trí Y để bật backdrop (default 40px)
 *
 * @example
 * const { visible, scrolled } = useHeaderScroll()
 * <header style={{ transform: visible ? 'translateY(0)' : 'translateY(-100%)' }}>
 */
export function useHeaderScroll(
    hideThreshold = 80,
    scrolledAt = 40
): UseHeaderScrollReturn {
    const [visible, setVisible] = useState(true)
    const [scrolled, setScrolled] = useState(false)
    const [scrollY, setScrollY]   = useState(0)

    // useRef để tránh stale closure trong callback
    const lastYRef = useRef(0)

    const handleScroll = useCallback(() => {
        const currentY = window.scrollY

        setScrollY(currentY)
        setScrolled(currentY > scrolledAt)

        // Luôn show khi ở gần đầu trang
        if (currentY < hideThreshold) {
            setVisible(true)
            lastYRef.current = currentY
            return
        }

        const delta = currentY - lastYRef.current

        // Scroll lên (delta âm) → hiện; scroll xuống → ẩn
        if (delta < -4) {
            setVisible(true)
        } else if (delta > 4) {
            setVisible(false)
        }

        lastYRef.current = currentY
    }, [hideThreshold, scrolledAt])

    useEffect(() => {
        // Set giá trị ban đầu qua rAF (tránh gọi setState đồng bộ trong effect)
        lastYRef.current = window.scrollY
        const rafId = requestAnimationFrame(handleScroll)

        window.addEventListener('scroll', handleScroll, { passive: true })
        return () => {
            cancelAnimationFrame(rafId)
            window.removeEventListener('scroll', handleScroll)
        }
    }, [handleScroll])

    return { visible, scrolled, scrollY }
}