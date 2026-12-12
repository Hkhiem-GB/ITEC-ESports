'use client'

import Link from 'next/link'
import EsportsBackdrop from '@/components/ui/EsportsBackdrop'

function AnimatedWord({
    text,
    delay,
    className = '',
}: {
    text: string
    delay: number
    className?: string
}) {
    return (
        <span
            className={`inline-block ${className}`}
            style={{
                animation: `heroWordIn 0.9s cubic-bezier(0.16,1,0.3,1) both`,
                animationDelay: `${delay}s`,
            }}
        >
            {text}
        </span>
    )
}

export default function HeroSection({
    ongoingCount = 0,
    totalTournaments = 0,
}: {
    ongoingCount?: number
    totalTournaments?: number
}) {
    return (
        <section
            id="hero"
            className="relative min-h-screen flex items-center justify-center overflow-hidden pt-24 pb-28"
            style={{ background: 'var(--bg-primary)' }}
            aria-label="Hero — Sự kiện & Giải đấu ESports CLB"
        >
            <style>{`
        @keyframes heroWordIn {
          from { opacity: 0; transform: translateY(56px) skewY(4deg); }
          to   { opacity: 1; transform: translateY(0) skewY(0); }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(24px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes scrollBounce {
          0%, 100% { transform: translateY(0); }
          50%       { transform: translateY(6px); }
        }
      `}</style>

            <EsportsBackdrop variant="hero" />

            <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                {/* Eyebrow */}
                <div
                    className="inline-flex items-center gap-3 mb-8"
                    style={{ animation: 'fadeInUp 0.6s ease both', animationDelay: '0.1s' }}
                >
                    <span
                        className="font-display text-xs tracking-[0.4em] uppercase font-semibold px-4 py-1.5 rounded-full"
                        style={{
                            color: '#FBBF24',
                            backgroundColor: 'rgba(239, 68, 68, 0.12)',
                            border: '1px solid rgba(249, 115, 22, 0.35)',
                        }}
                    >
                        Sự Kiện &amp; Giải Đấu CLB Thể Thao Điện Tử
                    </span>
                </div>

                {/* Main headline */}
                <h1 className="font-display font-bold leading-none mb-6 overflow-hidden">
                    <div
                        className="text-5xl sm:text-7xl lg:text-8xl xl:text-9xl tracking-tight"
                        style={{ color: 'var(--text-primary)' }}
                    >
                        <AnimatedWord text="PLAY" delay={0.2} />{' '}
                        <AnimatedWord text="HARD," delay={0.35} />
                    </div>
                    <div
                        className="text-5xl sm:text-7xl lg:text-8xl xl:text-9xl tracking-tight"
                        style={{ filter: 'drop-shadow(0 0 24px var(--red-glow-strong))' }}
                    >
                        <AnimatedWord text="WIN" delay={0.5} className="gradient-text" />{' '}
                        <AnimatedWord text="BIGGER" delay={0.65} className="gradient-text" />
                    </div>
                </h1>

                {/* Sub headline */}
                <p
                    className="text-lg sm:text-xl max-w-2xl mx-auto mb-9 leading-relaxed"
                    style={{
                        color: 'var(--text-secondary)',
                        animation: 'fadeInUp 0.7s ease both',
                        animationDelay: '0.85s',
                    }}
                >
                    Hệ thống sự kiện và giải đấu chính thức của ITEC ESports CLB — theo dõi lịch thi đấu, tỷ số trực tiếp từng ván và bảng xếp hạng tổng theo thời gian thực.
                </p>

                {/* Quick stats */}
                <div
                    className="flex flex-wrap justify-center gap-8 sm:gap-12 mt-12 pt-10"
                    style={{
                        borderTop: '1px solid var(--border)',
                        animation: 'fadeInUp 0.7s ease both',
                        animationDelay: '1.2s',
                    }}
                >
                    {[
                        { number: String(ongoingCount).padStart(2, '0'), label: 'Đang diễn ra' },
                        { number: String(totalTournaments).padStart(2, '0'), label: 'Tổng giải đấu' },
                        { number: 'LIVE', label: 'Cập nhật tỷ số' },
                        { number: '24/7', label: 'Bảng xếp hạng' },
                    ].map((stat) => (
                        <div key={stat.label} className="text-center">
                            <div
                                className="font-display font-bold text-3xl sm:text-4xl gradient-text"
                            >
                                {stat.number}
                            </div>
                            <div className="text-xs tracking-widest uppercase mt-1" style={{ color: 'var(--text-muted)' }}>
                                {stat.label}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Scroll indicator */}
            <a
                href="#tournaments"
                className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
                style={{ animation: 'fadeInUp 0.6s ease both', animationDelay: '1.5s' }}
                aria-label="Cuộn xuống các giải đấu"
            >
                <span className="text-xs tracking-[0.3em] uppercase" style={{ color: 'var(--text-muted)' }}>
                    Scroll
                </span>
                <div
                    className="w-5 h-8 rounded-full border flex items-start justify-center pt-1.5"
                    style={{ borderColor: 'var(--border-hover)' }}
                >
                    <div
                        className="w-1 h-2 rounded-full"
                        style={{
                            background: 'linear-gradient(180deg, #EF4444, #FBBF24)',
                            animation: 'scrollBounce 1.6s ease-in-out infinite',
                        }}
                    />
                </div>
            </a>
        </section>
    )
}
