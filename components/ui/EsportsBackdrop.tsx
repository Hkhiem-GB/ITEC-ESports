'use client'

import { useEffect, useRef } from 'react'

type BackdropVariant = 'hero' | 'tactical' | 'arena' | 'command'

interface EsportsBackdropProps {
    variant?: BackdropVariant
}

interface ShardParticle {
    x: number
    y: number
    vx: number
    vy: number
    size: number
    angle: number
    spin: number
    alpha: number
    phase: number
    hueMix: number
    kind: 'shard' | 'spark'
}

interface EnergySlash {
    yRatio: number
    speed: number
    progress: number
    widthRatio: number
    thickness: number
    hueMix: number
}

// Bảng màu lấy trực tiếp từ dải chữ WIN BIGGER (#DC2626 -> #EF4444 -> #F97316 -> #FBBF24)
const PALETTE = [
    [220, 38, 38],   // #DC2626 crimson
    [239, 68, 68],   // #EF4444 red
    [249, 115, 22],  // #F97316 coral orange
    [251, 191, 36],  // #FBBF24 warm gold
] as const

function samplePalette(t: number): [number, number, number] {
    const clamped = Math.max(0, Math.min(1, t))
    const scaled = clamped * (PALETTE.length - 1)
    const idx = Math.floor(scaled)
    const frac = scaled - idx
    const a = PALETTE[idx]
    const b = PALETTE[Math.min(PALETTE.length - 1, idx + 1)]
    return [
        Math.round(a[0] + (b[0] - a[0]) * frac),
        Math.round(a[1] + (b[1] - a[1]) * frac),
        Math.round(a[2] + (b[2] - a[2]) * frac),
    ]
}

export default function EsportsBackdrop({ variant = 'hero' }: EsportsBackdropProps) {
    const containerRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const container = containerRef.current
        const canvas = canvasRef.current
        if (!container || !canvas) return

        const ctx = canvas.getContext('2d')
        if (!ctx) return

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

        let isDark = document.documentElement.classList.contains('dark')
        const classObserver = new MutationObserver(() => {
            isDark = document.documentElement.classList.contains('dark')
        })
        classObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class'],
        })

        let width = 0
        let height = 0
        let dpr = 1
        let animId = 0
        let inView = true

        const particles: ShardParticle[] = []
        const particleCount = variant === 'hero' ? 76 : variant === 'arena' ? 52 : 42

        const slashes: EnergySlash[] = [
            { yRatio: 0.24, speed: 0.28, progress: 0.1, widthRatio: 0.42, thickness: 3.2, hueMix: 0.2 },
            { yRatio: 0.52, speed: 0.22, progress: 0.55, widthRatio: 0.5, thickness: 4, hueMix: 0.65 },
            { yRatio: 0.78, speed: 0.32, progress: 0.8, widthRatio: 0.36, thickness: 2.6, hueMix: 0.9 },
        ]

        const seedParticles = () => {
            particles.length = 0
            for (let i = 0; i < particleCount; i++) {
                const depth = 0.55 + Math.random() * 1.1
                const isShard = i % 3 === 0
                particles.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    vx: (Math.random() - 0.35) * 0.65 * depth,
                    vy: -(0.55 + Math.random() * 1.15) * depth,
                    size: isShard ? (3.2 + Math.random() * 3.8) * depth : (1.2 + Math.random() * 2.1) * depth,
                    angle: Math.random() * Math.PI * 2,
                    spin: (Math.random() - 0.5) * 0.03,
                    alpha: 0.45 + Math.random() * 0.5,
                    phase: Math.random() * Math.PI * 2,
                    hueMix: Math.random(),
                    kind: isShard ? 'shard' : 'spark',
                })
            }
        }

        const updateSize = () => {
            const rect = container.getBoundingClientRect()
            width = Math.max(1, Math.floor(rect.width))
            height = Math.max(1, Math.floor(rect.height))
            dpr = Math.min(window.devicePixelRatio || 1, 1.5)
            canvas.width = Math.floor(width * dpr)
            canvas.height = Math.floor(height * dpr)
            canvas.style.width = `${width}px`
            canvas.style.height = `${height}px`
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            if (particles.length === 0) {
                seedParticles()
            }
        }

        updateSize()
        const resizeObserver = new ResizeObserver(() => updateSize())
        resizeObserver.observe(container)

        let t = 0

        const drawHexPulse = (cx: number, cy: number, radius: number, alpha: number, rot: number) => {
            if (alpha <= 0.005 || radius <= 8) return
            const grad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius)
            grad.addColorStop(0, `rgba(220, 38, 38, ${alpha.toFixed(3)})`)
            grad.addColorStop(0.5, `rgba(249, 115, 22, ${(alpha * 0.95).toFixed(3)})`)
            grad.addColorStop(1, `rgba(251, 191, 36, ${alpha.toFixed(3)})`)

            ctx.strokeStyle = grad
            ctx.lineWidth = 1.6
            ctx.beginPath()
            for (let side = 0; side < 6; side++) {
                const a = rot + (side * Math.PI) / 3
                const px = cx + Math.cos(a) * radius
                const py = cy + Math.sin(a) * radius
                if (side === 0) ctx.moveTo(px, py)
                else ctx.lineTo(px, py)
            }
            ctx.closePath()
            ctx.stroke()
        }

        const drawKineticWave = (
            yRatio: number,
            amp: number,
            freq: number,
            speed: number,
            thickness: number,
            alphaScale: number
        ) => {
            const baseY = height * yRatio
            const grad = ctx.createLinearGradient(0, baseY - amp, width, baseY + amp)
            const a1 = (isDark ? 0.22 : 0.13) * alphaScale
            const a2 = (isDark ? 0.34 : 0.18) * alphaScale
            const a3 = (isDark ? 0.26 : 0.14) * alphaScale

            grad.addColorStop(0, 'rgba(220, 38, 38, 0)')
            grad.addColorStop(0.2, `rgba(239, 68, 68, ${a1.toFixed(3)})`)
            grad.addColorStop(0.52, `rgba(249, 115, 22, ${a2.toFixed(3)})`)
            grad.addColorStop(0.82, `rgba(251, 191, 36, ${a3.toFixed(3)})`)
            grad.addColorStop(1, 'rgba(251, 191, 36, 0)')

            ctx.beginPath()
            const step = Math.max(16, Math.floor(width / 40))
            for (let x = 0; x <= width + step; x += step) {
                const wave =
                    Math.sin(x * freq + t * speed) * amp +
                    Math.cos(x * freq * 0.65 - t * speed * 0.8) * (amp * 0.42)
                const y = baseY + wave
                if (x === 0) ctx.moveTo(x, y)
                else ctx.lineTo(x, y)
            }
            for (let x = width + step; x >= 0; x -= step) {
                const wave =
                    Math.sin(x * freq + t * speed + 0.45) * amp +
                    Math.cos(x * freq * 0.65 - t * speed * 0.8) * (amp * 0.42)
                ctx.lineTo(x, baseY + wave + thickness)
            }
            ctx.closePath()
            ctx.fillStyle = grad
            ctx.fill()
        }

        const render = () => {
            ctx.clearRect(0, 0, width, height)
            t += 0.018

            ctx.save()
            if (isDark) {
                ctx.globalCompositeOperation = 'lighter'
            }

            const intensity = variant === 'hero' ? 1.25 : 0.95

            // 1. Sóng năng lượng chuyển động mạnh mẽ theo tone WIN BIGGER
            drawKineticWave(0.26, 38, 0.0034, 1.35, 58, intensity)
            drawKineticWave(0.54, 48, 0.0028, -1.05, 76, intensity * 0.95)
            drawKineticWave(0.82, 32, 0.004, 1.55, 48, intensity * 0.85)

            // 2. Sóng xung kích lục giác Esports tỏa ra từ tâm sân đấu
            const cx = width * 0.5
            const cy = height * 0.48
            const maxR = Math.max(width, height) * 0.58
            for (let k = 0; k < 3; k++) {
                const phase = ((t * 0.16 + k / 3) % 1)
                const r = 70 + phase * maxR
                const fade = Math.sin(phase * Math.PI)
                const ringAlpha = fade * (isDark ? 0.24 : 0.16) * (variant === 'hero' ? 1.15 : 0.85)
                drawHexPulse(cx, cy, r, ringAlpha, t * 0.14 + k * 0.4)
            }

            // 3. Tia năng lượng chéo tốc độ cao (Esports energy slashes)
            for (let i = 0; i < slashes.length; i++) {
                const s = slashes[i]
                if (!reduceMotion) {
                    s.progress = (s.progress + s.speed * 0.012) % 1.4
                }
                const slashW = width * s.widthRatio
                const headX = -slashW * 0.3 + s.progress * (width + slashW * 1.1)
                const headY = height * s.yRatio - (s.progress - 0.5) * 90
                const tailX = headX - slashW
                const tailY = headY + slashW * 0.16

                const [r, g, b] = samplePalette(s.hueMix)
                const grad = ctx.createLinearGradient(tailX, tailY, headX, headY)
                grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`)
                grad.addColorStop(0.65, `rgba(${r}, ${g}, ${b}, ${(isDark ? 0.35 : 0.2).toFixed(3)})`)
                grad.addColorStop(0.95, `rgba(255, 236, 179, ${(isDark ? 0.72 : 0.45).toFixed(3)})`)
                grad.addColorStop(1, `rgba(255, 255, 255, 0)`)

                ctx.strokeStyle = grad
                ctx.lineWidth = s.thickness
                ctx.lineCap = 'round'
                ctx.beginPath()
                ctx.moveTo(tailX, tailY)
                ctx.lineTo(headX, headY)
                ctx.stroke()
            }

            // 4. Mảnh tinh thể góc cạnh & tàn lửa tốc độ cao
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i]
                if (!reduceMotion) {
                    p.x += p.vx + Math.sin(t * 1.4 + p.phase) * 0.22
                    p.y += p.vy
                    p.angle += p.spin

                    if (p.y < -28) {
                        p.y = height + 28
                        p.x = Math.random() * width
                    }
                    if (p.x < -28) p.x = width + 28
                    if (p.x > width + 28) p.x = -28
                }

                const [r, g, b] = samplePalette(p.hueMix)
                const twinkle = 0.62 + 0.38 * Math.sin(t * 3 + p.phase)
                const a = p.alpha * twinkle * (isDark ? 0.92 : 0.7)

                if (p.kind === 'shard') {
                    // Mảnh kim cương Esports xoay mượt
                    ctx.save()
                    ctx.translate(p.x, p.y)
                    ctx.rotate(p.angle)
                    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(a * 0.72).toFixed(3)})`
                    ctx.strokeStyle = `rgba(255, 238, 200, ${(a * 0.55).toFixed(3)})`
                    ctx.lineWidth = 0.8
                    ctx.beginPath()
                    ctx.moveTo(0, -p.size)
                    ctx.lineTo(p.size * 0.65, 0)
                    ctx.lineTo(0, p.size)
                    ctx.lineTo(-p.size * 0.65, 0)
                    ctx.closePath()
                    ctx.fill()
                    ctx.stroke()
                    ctx.restore()
                } else {
                    // Tia lửa bay lên kèm vệt đuôi động lực
                    const tailLen = 14 + Math.abs(p.vy) * 10
                    const trailGrad = ctx.createLinearGradient(
                        p.x,
                        p.y,
                        p.x - p.vx * 10,
                        p.y + tailLen
                    )
                    trailGrad.addColorStop(0, `rgba(255, 244, 214, ${a.toFixed(3)})`)
                    trailGrad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${(a * 0.7).toFixed(3)})`)
                    trailGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)

                    ctx.strokeStyle = trailGrad
                    ctx.lineWidth = p.size * 0.95
                    ctx.lineCap = 'round'
                    ctx.beginPath()
                    ctx.moveTo(p.x, p.y)
                    ctx.lineTo(p.x - p.vx * 10, p.y + tailLen)
                    ctx.stroke()
                }
            }

            ctx.restore()

            if (!reduceMotion && inView && !document.hidden) {
                animId = requestAnimationFrame(render)
            } else {
                animId = 0
            }
        }

        const scheduleRender = () => {
            if (!reduceMotion && inView && !document.hidden && animId === 0) {
                animId = requestAnimationFrame(render)
            }
        }

        const intersectionObserver = new IntersectionObserver(
            (entries) => {
                inView = entries[0]?.isIntersecting ?? true
                if (inView) {
                    scheduleRender()
                } else if (animId !== 0) {
                    cancelAnimationFrame(animId)
                    animId = 0
                }
            },
            { threshold: 0.01 }
        )
        intersectionObserver.observe(container)

        const onVisibilityChange = () => {
            if (document.hidden && animId !== 0) {
                cancelAnimationFrame(animId)
                animId = 0
            } else if (!document.hidden) {
                scheduleRender()
            }
        }
        document.addEventListener('visibilitychange', onVisibilityChange)

        render()

        return () => {
            cancelAnimationFrame(animId)
            intersectionObserver.disconnect()
            document.removeEventListener('visibilitychange', onVisibilityChange)
            resizeObserver.disconnect()
            classObserver.disconnect()
        }
    }, [variant])

    return (
        <div
            ref={containerRef}
            className="absolute inset-0 overflow-hidden pointer-events-none select-none"
            aria-hidden="true"
        >
            {/* Hai lớp ánh sáng động tone Đỏ -> Cam -> Vàng */}
            <div
                className="absolute -top-1/4 -left-1/4 w-[75%] h-[75%] rounded-full backdrop-orb-1"
                style={{
                    background:
                        'radial-gradient(circle, rgba(239, 68, 68, 0.18) 0%, rgba(249, 115, 22, 0.08) 45%, transparent 72%)',
                    filter: 'blur(50px)',
                }}
            />
            <div
                className="absolute -bottom-1/4 -right-1/4 w-[75%] h-[75%] rounded-full backdrop-orb-2"
                style={{
                    background:
                        'radial-gradient(circle, rgba(251, 191, 36, 0.16) 0%, rgba(239, 68, 68, 0.08) 48%, transparent 72%)',
                    filter: 'blur(54px)',
                }}
            />

            {/* Các mũi tên động lực Esports (>>) ở hai bên sườn */}
            <svg
                className="hidden md:block absolute left-6 top-1/2 -translate-y-1/2 w-12 h-24 backdrop-chevron-left"
                viewBox="0 0 48 96"
                fill="none"
                style={{ color: '#F97316' }}
            >
                <path d="M8 20L24 48L8 76" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M22 20L38 48L22 76" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
            </svg>
            <svg
                className="hidden md:block absolute right-6 top-1/2 -translate-y-1/2 w-12 h-24 backdrop-chevron-right"
                viewBox="0 0 48 96"
                fill="none"
                style={{ color: '#F97316' }}
            >
                <path d="M40 20L24 48L40 76" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M26 20L10 48L26 76" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
            </svg>

            {/* Canvas sóng xung kích lục giác, tia cắt năng lượng & tinh thể Esports */}
            <canvas ref={canvasRef} className="absolute inset-0" />
        </div>
    )
}
