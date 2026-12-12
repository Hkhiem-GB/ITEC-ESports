'use client'

import { useEffect, useRef, type ReactNode, type CSSProperties } from 'react'

type Direction = 'up' | 'left' | 'right' | 'scale'
type RevealTag = 'div' | 'section' | 'article' | 'aside' | 'header' | 'footer' | 'main' | 'nav' | 'span'

interface ScrollRevealProps {
    children: ReactNode
    direction?: Direction
    delay?: number          // ms
    threshold?: number      // 0–1
    className?: string
    style?: CSSProperties
    as?: RevealTag
}

export default function ScrollReveal({
                                         children,
                                         direction = 'up',
                                         delay = 0,
                                         threshold = 0.15,
                                         className = '',
                                         style,
                                         as: Tag = 'div',
                                     }: ScrollRevealProps) {
    const ref = useRef<HTMLElement>(null)

    useEffect(() => {
        const el = ref.current
        if (!el) return

        // Apply initial hidden state
        el.style.opacity = '0'
        el.style.transitionProperty = 'opacity, transform'
        el.style.transitionDuration = '0.7s'
        el.style.transitionTimingFunction = 'cubic-bezier(0.16,1,0.3,1)'
        el.style.transitionDelay = delay ? `${delay}ms` : '0ms'

        switch (direction) {
            case 'up':    el.style.transform = 'translateY(48px)';  break
            case 'left':  el.style.transform = 'translateX(-48px)'; break
            case 'right': el.style.transform = 'translateX(48px)';  break
            case 'scale': el.style.transform = 'scale(0.92)';       break
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    el.style.opacity = '1'
                    el.style.transform = 'none'
                    observer.unobserve(el)
                }
            },
            { threshold }
        )

        observer.observe(el)
        return () => observer.disconnect()
    }, [direction, delay, threshold])

    const setRef = (node: HTMLElement | null) => {
        ref.current = node
    }

    return (
        <Tag ref={setRef} className={className} style={style}>
            {children}
        </Tag>
    )
}