'use client'

import Link from 'next/link'
import { CLUB_INFO, NAV_LINKS } from '@/lib/constants'

function FacebookIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10.5" fill="#1877F2" />
            <path
                d="M15.4 12.8l.45-2.9h-2.78V8.02c0-.79.39-1.56 1.63-1.56h1.26V4s-1.14-.2-2.24-.2c-2.28 0-3.77 1.38-3.77 3.88v2.22H7.4v2.9h2.55v7.02a10.2 10.2 0 003.12 0V12.8h2.33z"
                fill="#FFFFFF"
            />
        </svg>
    )
}

function DiscordIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path
                fill="#5865F2"
                fillRule="evenodd"
                clipRule="evenodd"
                d="M20.317 4.37a19.791 19.791 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 00.031.057 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 00-.041-.106 13.107 13.107 0 01-1.872-.892.077.077 0 01-.008-.128 10.2 10.2 0 00.372-.292.074.074 0 01.077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 01.078.01c.12.098.246.198.373.292a.077.077 0 01-.006.127 12.299 12.299 0 01-1.873.892.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.839 19.839 0 006.002-3.03.077.077 0 00.032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 00-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"
            />
        </svg>
    )
}

function TiktokIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path
                d="M15.8 3.2c.7 1.65 2.02 2.84 3.7 3.25v2.68a6.8 6.8 0 01-3.7-1.15v5.32a5.5 5.5 0 11-4.8-5.45v2.77a2.8 2.8 0 102.05 2.68V3.2h2.75z"
                fill="#25F4EE"
                transform="translate(-0.7, -0.5)"
            />
            <path
                d="M15.8 3.2c.7 1.65 2.02 2.84 3.7 3.25v2.68a6.8 6.8 0 01-3.7-1.15v5.32a5.5 5.5 0 11-4.8-5.45v2.77a2.8 2.8 0 102.05 2.68V3.2h2.75z"
                fill="#FE2C55"
                transform="translate(0.7, 0.5)"
            />
            <path
                d="M15.8 3.2c.7 1.65 2.02 2.84 3.7 3.25v2.68a6.8 6.8 0 01-3.7-1.15v5.32a5.5 5.5 0 11-4.8-5.45v2.77a2.8 2.8 0 102.05 2.68V3.2h2.75z"
                fill="var(--text-primary)"
            />
        </svg>
    )
}

const SOCIAL_LINKS = [
    {
        label: 'Facebook',
        icon: <FacebookIcon />,
        href: 'https://web.facebook.com/itec.ictu',
        accentBorder: 'rgba(24, 119, 242, 0.35)',
        hoverShadow: '0 0 14px rgba(24, 119, 242, 0.25)',
    },
    {
        label: 'Discord',
        icon: <DiscordIcon />,
        href: 'https://discord.gg',
        accentBorder: 'rgba(88, 101, 242, 0.35)',
        hoverShadow: '0 0 14px rgba(88, 101, 242, 0.25)',
    },
    {
        label: 'TikTok',
        icon: <TiktokIcon />,
        href: 'https://www.tiktok.com/@itec_ictu',
        accentBorder: 'rgba(254, 44, 85, 0.35)',
        hoverShadow: '0 0 14px rgba(37, 244, 238, 0.22)',
    },
]

export default function Footer() {
    const currentYear = new Date().getFullYear()

    return (
        <footer
            id="contact"
            className="relative"
            style={{
                background: 'var(--footer-bg)',
                borderTop: '1px solid rgba(239, 68, 68, 0.32)',
            }}
            role="contentinfo"
        >
            <div
                style={{
                    height: '3px',
                    background: 'linear-gradient(90deg, transparent 0%, #DC2626 20%, #F97316 50%, #FBBF24 80%, transparent 100%)',
                    boxShadow: '0 0 18px var(--red-glow-strong)',
                }}
            />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                    {/* ── Col 1: Brand ── */}
                    <div>
                        <div className="flex items-center gap-2.5 mb-4">
                            <svg width="36" height="36" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                                <path
                                    d="M16 2L28 8.5V23.5L16 30L4 23.5V8.5L16 2Z"
                                    fill="var(--red)"
                                    opacity="0.15"
                                    stroke="var(--red)"
                                    strokeWidth="1.5"
                                />
                                <rect x="9" y="13" width="14" height="8" rx="4" fill="var(--red)" opacity="0.9" />
                                <circle cx="12" cy="16" r="1.2" fill="white" />
                                <circle cx="20" cy="16" r="1.2" fill="white" />
                            </svg>
                            <div>
                                <div
                                    className="font-display font-bold text-xl tracking-wider uppercase leading-none"
                                    style={{ color: 'var(--text-primary)' }}
                                >
                                    {CLUB_INFO.name}
                                </div>
                                <div
                                    className="font-display text-xs tracking-[0.2em] uppercase mt-0.5"
                                    style={{ color: 'var(--red)' }}
                                >
                                    {CLUB_INFO.subName}
                                </div>
                            </div>
                        </div>

                        <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--text-secondary)' }}>
                            Cổng thông tin sự kiện, giải đấu và bảng xếp hạng trực tuyến chính thức của {CLUB_INFO.fullName}.
                        </p>

                        <div className="flex items-center gap-3">
                            {SOCIAL_LINKS.map((s) => (
                                <a
                                    key={s.label}
                                    href={s.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={s.label}
                                    title={s.label}
                                    className="flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-200 hover:-translate-y-0.5 hover:scale-105"
                                    style={{
                                        background: 'var(--bg-card)',
                                        border: `1px solid ${s.accentBorder}`,
                                        boxShadow: s.hoverShadow,
                                    }}
                                >
                                    {s.icon}
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* ── Col 2: Navigation ── */}
                    <div>
                        <h3
                            className="font-display font-bold text-sm tracking-[0.15em] uppercase mb-5 pb-2"
                            style={{
                                color: 'var(--text-primary)',
                                borderBottom: '1px solid var(--border)',
                            }}
                        >
                            Điều hướng
                        </h3>
                        <ul className="flex flex-col gap-2.5">
                            {NAV_LINKS.map((link) => (
                                <li key={link.href}>
                                    <Link
                                        href={link.href}
                                        className="flex items-center gap-2 text-sm transition-colors duration-200 hover:text-[var(--red)]"
                                        style={{ color: 'var(--text-secondary)' }}
                                    >
                                        <span className="w-4 h-[1.5px] rounded inline-block" style={{ background: 'var(--red)' }} />
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* ── Col 3: Contact ── */}
                    <div>
                        <h3
                            className="font-display font-bold text-sm tracking-[0.15em] uppercase mb-5 pb-2"
                            style={{
                                color: 'var(--text-primary)',
                                borderBottom: '1px solid var(--border)',
                            }}
                        >
                            Liên hệ BTC
                        </h3>
                        <ul className="flex flex-col gap-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                            <li className="flex items-start gap-2.5">
                                <span>📍</span>
                                <span>{CLUB_INFO.address}</span>
                            </li>
                            <li className="flex items-start gap-2.5">
                                <span>📧</span>
                                <span>{CLUB_INFO.email}</span>
                            </li>
                        </ul>
                    </div>
                </div>

                <div
                    className="mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3"
                    style={{ borderTop: '1px solid var(--border)' }}
                >
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        © {currentYear} {CLUB_INFO.fullName}. All rights reserved.
                    </p>
                    <div className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                        <span>ITEC ESports</span>
                        <span style={{ color: 'var(--red)' }}>•</span>
                        <span>Event &amp; Tournament Platform</span>
                    </div>
                </div>
            </div>
        </footer>
    )
}
