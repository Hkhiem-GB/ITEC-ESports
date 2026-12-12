'use client'

import { useEffect, useRef, useState } from 'react'
import { signIn, signOut, useSession } from 'next-auth/react'
import Image from 'next/image'
import Link from 'next/link'
import { useTheme } from '@/hooks/useTheme'
import { useHeaderScroll } from '@/hooks/useHeaderScroll'
import { useToast } from '@/components/ui/ToastProvider'
import { NAV_LINKS, ROLE_LABELS } from '@/lib/constants'
import type { UserRole } from '@/lib/types'

function SunIcon({ className }: { className?: string }) {
    return (
        <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <line x1="12" y1="2" x2="12" y2="4" />
            <line x1="12" y1="20" x2="12" y2="22" />
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
            <line x1="2" y1="12" x2="4" y2="12" />
            <line x1="20" y1="12" x2="22" y2="12" />
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
        </svg>
    )
}

function MoonIcon({ className }: { className?: string }) {
    return (
        <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
        </svg>
    )
}

function HamburgerIcon({ open }: { open: boolean }) {
    return (
        <span className="flex flex-col justify-center items-center w-6 h-6 gap-[5px]" aria-hidden="true">
            <span
                className="block h-[2px] w-6 bg-current rounded transition-all duration-300"
                style={open ? { transform: 'translateY(7px) rotate(45deg)' } : {}}
            />
            <span
                className="block h-[2px] w-6 bg-current rounded transition-all duration-300"
                style={open ? { opacity: 0 } : {}}
            />
            <span
                className="block h-[2px] w-6 bg-current rounded transition-all duration-300"
                style={open ? { transform: 'translateY(-7px) rotate(-45deg)' } : {}}
            />
        </span>
    )
}

export default function Header({ googleEnabled = true }: { googleEnabled?: boolean }) {
    const { theme, toggleTheme, mounted } = useTheme()
    const { visible, scrolled } = useHeaderScroll()
    const { data: session, status } = useSession()
    const toast = useToast()

    const [mobileOpen, setMobileOpen] = useState(false)
    const [accountMenuOpen, setAccountMenuOpen] = useState(false)
    const [mobileAccountOpen, setMobileAccountOpen] = useState(false)
    const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false)
    const [loggingOut, setLoggingOut] = useState(false)
    const accountMenuRef = useRef<HTMLDivElement>(null)

    const userRole = (session?.user?.role || 'user') as UserRole
    const canAccessManage = Boolean(session?.user) && (userRole === 'admin' || userRole === 'member')

    useEffect(() => {
        const onResize = () => {
            if (window.innerWidth >= 768) setMobileOpen(false)
        }
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
    }, [])

    useEffect(() => {
        if (!logoutConfirmOpen || loggingOut) return
        const onEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setLogoutConfirmOpen(false)
        }
        document.addEventListener('keydown', onEsc)
        return () => document.removeEventListener('keydown', onEsc)
    }, [logoutConfirmOpen, loggingOut])

    useEffect(() => {
        if (!accountMenuOpen) return
        const onOutsideClick = (e: MouseEvent) => {
            if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
                setAccountMenuOpen(false)
            }
        }
        const onEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setAccountMenuOpen(false)
        }
        document.addEventListener('mousedown', onOutsideClick)
        document.addEventListener('keydown', onEsc)
        return () => {
            document.removeEventListener('mousedown', onOutsideClick)
            document.removeEventListener('keydown', onEsc)
        }
    }, [accountMenuOpen])

    const handleGoogleSignIn = () => {
        if (!googleEnabled) {
            toast.info(
                'Chưa cấu hình Google OAuth',
                'Thêm AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET và AUTH_SECRET vào .env.local rồi khởi động lại server.'
            )
            return
        }
        void signIn('google')
    }

    return (
        <>
            <header
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    zIndex: 50,
                    transform: visible ? 'translateY(0)' : 'translateY(-100%)',
                    transition: 'transform 0.35s cubic-bezier(0.16,1,0.3,1), background 0.3s ease, box-shadow 0.3s ease',
                    background: scrolled ? 'var(--header-bg)' : 'transparent',
                    backdropFilter: scrolled ? 'blur(16px)' : 'none',
                    WebkitBackdropFilter: scrolled ? 'blur(16px)' : 'none',
                    borderBottom: scrolled ? '1px solid var(--border)' : '1px solid transparent',
                }}
            >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-20 gap-4">
                        {/* ── Logo ── */}
                        <Link href="/" className="flex items-center gap-3 group shrink-0" aria-label="ITEC ESports trang chủ">
                            <div className="relative flex items-center justify-center">
                                <div
                                    className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-md"
                                    style={{ backgroundColor: 'var(--red)' }}
                                />
                                <div
                                    className="relative p-1 rounded-full border"
                                    style={{ borderColor: 'var(--red)', backgroundColor: 'var(--bg-card)' }}
                                >
                                    <Image
                                        src="/images/logo-itec.png"
                                        alt="ITEC ESports Logo"
                                        width={28}
                                        height={28}
                                        className="w-7 h-7 object-contain shrink-0 rounded-full"
                                        priority
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col leading-none">
                                <span
                                    className="font-display font-bold text-xl tracking-wider uppercase transition-colors duration-300"
                                    style={{ color: 'var(--text-primary)', lineHeight: 1 }}
                                >
                                    ITEC
                                </span>
                                <span
                                    className="font-display text-[11px] tracking-[0.25em] uppercase font-semibold mt-1"
                                    style={{ color: 'var(--red)', lineHeight: 1 }}
                                >
                                    ESports
                                </span>
                            </div>
                        </Link>

                        {/* ── Desktop nav ── */}
                        <nav
                            className="hidden md:flex flex-1 justify-center items-center gap-5 lg:gap-8"
                            role="navigation"
                            aria-label="Navigation chính"
                        >
                            {NAV_LINKS.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    prefetch={true}
                                    className="relative py-2 font-display font-semibold text-[15px] tracking-wider uppercase group transition-colors duration-300 whitespace-nowrap"
                                    style={{ color: 'var(--text-secondary)' }}
                                >
                                    <span className="group-hover:text-[var(--text-primary)] transition-colors">
                                        {link.label}
                                    </span>
                                    <span
                                        className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 h-[2px] w-0 group-hover:w-full transition-all duration-300 rounded-full"
                                        style={{ background: 'var(--red)', opacity: 0.85 }}
                                    />
                                </Link>
                            ))}
                        </nav>

                        {/* ── Right controls ── */}
                        <div className="flex items-center justify-end gap-2.5 sm:gap-3 shrink-0">
                            {/* Theme toggle */}
                            {mounted && (
                                <button
                                    onClick={toggleTheme}
                                    aria-label="Chuyển đổi giao diện"
                                    className="relative p-2.5 rounded-full transition-all duration-300 overflow-hidden border border-transparent hover:border-[var(--border)] cursor-pointer"
                                    style={{ color: 'var(--text-primary)', backgroundColor: 'var(--header-bg)' }}
                                >
                                    <div className="relative w-5 h-5 flex items-center justify-center">
                                        <SunIcon
                                            className={`absolute transition-all duration-500 ease-in-out ${
                                                theme === 'dark' ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'
                                            }`}
                                        />
                                        <MoonIcon
                                            className={`absolute transition-all duration-500 ease-in-out ${
                                                theme === 'dark' ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'
                                            }`}
                                        />
                                    </div>
                                </button>
                            )}

                            {/* Nút Quản lý (chỉ dành cho admin & member) */}
                            {canAccessManage && (
                                <Link
                                    href="/manage"
                                    prefetch={true}
                                    className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded font-display font-bold text-sm tracking-wider uppercase transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap"
                                    style={{
                                        border: '1px solid var(--red)',
                                        backgroundColor: 'var(--red-glow)',
                                        color: 'var(--red)',
                                    }}
                                >
                                    Quản lý
                                </Link>
                            )}

                            {/* Auth section: Ấn vào tài khoản để hiển thị lựa chọn Đăng xuất */}
                            {status === 'loading' ? (
                                <div
                                    className="hidden md:block w-28 h-9 rounded-full animate-pulse"
                                    style={{ backgroundColor: 'var(--bg-card)' }}
                                />
                            ) : session?.user ? (
                                <div ref={accountMenuRef} className="hidden md:block relative">
                                    <button
                                        type="button"
                                        onClick={() => setAccountMenuOpen((prev) => !prev)}
                                        aria-expanded={accountMenuOpen}
                                        aria-haspopup="menu"
                                        className="flex items-center gap-2 px-3 py-1.5 rounded-full transition-all cursor-pointer"
                                        style={{
                                            backgroundColor: 'var(--bg-card)',
                                            border: `1px solid ${accountMenuOpen ? 'var(--red)' : 'var(--border)'}`,
                                            boxShadow: accountMenuOpen ? '0 0 0 3px var(--red-glow)' : 'none',
                                        }}
                                    >
                                        {session.user.image ? (
                                            <img
                                                src={session.user.image}
                                                alt={session.user.name || 'User'}
                                                className="w-6 h-6 rounded-full object-cover shrink-0"
                                            />
                                        ) : (
                                            <span
                                                className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                                                style={{ backgroundColor: 'var(--red)' }}
                                            >
                                                {(session.user.name || 'U')[0].toUpperCase()}
                                            </span>
                                        )}
                                        <span
                                            className="text-xs font-medium max-w-[110px] truncate"
                                            style={{ color: 'var(--text-primary)' }}
                                        >
                                            {session.user.name}
                                        </span>
                                        <span
                                            className="text-[10px] font-display font-bold uppercase px-1.5 py-0.5 rounded"
                                            style={{
                                                backgroundColor: `${ROLE_LABELS[userRole].color}22`,
                                                color: ROLE_LABELS[userRole].color,
                                                border: `1px solid ${ROLE_LABELS[userRole].color}55`,
                                            }}
                                        >
                                            {ROLE_LABELS[userRole].label}
                                        </span>
                                        <svg
                                            width="14"
                                            height="14"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            className={`transition-transform duration-200 ${accountMenuOpen ? 'rotate-180' : ''}`}
                                            style={{ color: 'var(--text-muted)' }}
                                            aria-hidden="true"
                                        >
                                            <polyline points="6 9 12 15 18 9" />
                                        </svg>
                                    </button>

                                    {accountMenuOpen && (
                                        <div
                                            role="menu"
                                            className="absolute right-0 mt-2 w-60 rounded-xl p-2 shadow-2xl z-50"
                                            style={{
                                                backgroundColor: 'var(--bg-card)',
                                                border: '1px solid var(--border-hover)',
                                                backdropFilter: 'blur(16px)',
                                            }}
                                        >
                                            <div className="px-3 py-2 mb-1" style={{ borderBottom: '1px solid var(--border)' }}>
                                                <div className="font-display font-bold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                                                    {session.user.name}
                                                </div>
                                                <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                                                    {session.user.email}
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                role="menuitem"
                                                onClick={() => {
                                                    setAccountMenuOpen(false)
                                                    setLogoutConfirmOpen(true)
                                                }}
                                                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-display font-bold uppercase tracking-wider cursor-pointer transition-colors hover:bg-[var(--red-glow)]"
                                                style={{ color: 'var(--red)' }}
                                            >
                                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                                    <polyline points="16 17 21 12 16 7" />
                                                    <line x1="21" y1="12" x2="9" y2="12" />
                                                </svg>
                                                Đăng xuất
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <button
                                    onClick={handleGoogleSignIn}
                                    className="btn-primary hidden md:inline-flex py-2 px-5 text-sm whitespace-nowrap shadow-lg"
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                        <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z" />
                                    </svg>
                                    Đăng nhập
                                </button>
                            )}

                            {/* Mobile hamburger */}
                            <button
                                className="md:hidden p-2.5 rounded-md transition-colors duration-200 ml-1"
                                style={{ color: 'var(--text-primary)' }}
                                onClick={() => setMobileOpen(!mobileOpen)}
                                aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
                                aria-expanded={mobileOpen}
                            >
                                <HamburgerIcon open={mobileOpen} />
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* ── Mobile nav drawer ── */}
            <div
                className="md:hidden fixed inset-0 z-40 flex flex-col"
                style={{ pointerEvents: mobileOpen ? 'auto' : 'none' }}
                aria-hidden={!mobileOpen}
            >
                <div
                    className="absolute inset-0 transition-opacity duration-300"
                    style={{
                        background: 'var(--overlay)',
                        backdropFilter: 'blur(8px)',
                        opacity: mobileOpen ? 1 : 0,
                    }}
                    onClick={() => setMobileOpen(false)}
                />

                <nav
                    className="absolute top-20 left-0 right-0 flex flex-col py-6 px-4 gap-2 shadow-2xl"
                    style={{
                        background: 'var(--bg-card)',
                        borderBottom: '1px solid var(--border)',
                        transform: mobileOpen ? 'translateY(0)' : 'translateY(-20px)',
                        opacity: mobileOpen ? 1 : 0,
                        transition: 'transform 0.4s cubic-bezier(0.16,1,0.3,1), opacity 0.4s ease',
                    }}
                    role="navigation"
                >
                    {NAV_LINKS.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="font-display font-semibold text-[15px] tracking-widest uppercase py-3.5 px-5 rounded-lg transition-all duration-200"
                            style={{ color: 'var(--text-secondary)' }}
                            onClick={() => setMobileOpen(false)}
                        >
                            {link.label}
                        </Link>
                    ))}

                    {canAccessManage && (
                        <Link
                            href="/manage"
                            className="font-display font-bold text-[15px] tracking-widest uppercase py-3.5 px-5 rounded-lg"
                            style={{ color: 'var(--red)', backgroundColor: 'var(--red-glow)' }}
                            onClick={() => setMobileOpen(false)}
                        >
                            Quản lý
                        </Link>
                    )}

                    <div className="mt-3 px-2 flex flex-col gap-2">
                        {session?.user ? (
                            <div
                                className="rounded-lg overflow-hidden"
                                style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
                            >
                                <button
                                    type="button"
                                    onClick={() => setMobileAccountOpen((prev) => !prev)}
                                    aria-expanded={mobileAccountOpen}
                                    className="w-full flex items-center justify-between px-4 py-3 text-sm cursor-pointer"
                                >
                                    <span className="truncate font-medium" style={{ color: 'var(--text-primary)' }}>
                                        {session.user.name}
                                    </span>
                                    <span className="flex items-center gap-2 shrink-0">
                                        <span
                                            className="text-xs font-display font-bold uppercase"
                                            style={{ color: ROLE_LABELS[userRole].color }}
                                        >
                                            {ROLE_LABELS[userRole].label}
                                        </span>
                                        <svg
                                            width="14"
                                            height="14"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            className={`transition-transform duration-200 ${mobileAccountOpen ? 'rotate-180' : ''}`}
                                            style={{ color: 'var(--text-muted)' }}
                                            aria-hidden="true"
                                        >
                                            <polyline points="6 9 12 15 18 9" />
                                        </svg>
                                    </span>
                                </button>

                                {mobileAccountOpen && (
                                    <div className="px-3 pb-3 pt-1" style={{ borderTop: '1px solid var(--border)' }}>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setMobileAccountOpen(false)
                                                setMobileOpen(false)
                                                setLogoutConfirmOpen(true)
                                            }}
                                            className="w-full py-2.5 px-3 rounded-lg font-display font-bold text-xs uppercase tracking-wider text-center cursor-pointer"
                                            style={{ backgroundColor: 'var(--red-glow)', color: 'var(--red)' }}
                                        >
                                            Đăng xuất
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <button
                                onClick={() => {
                                    setMobileOpen(false)
                                    handleGoogleSignIn()
                                }}
                                className="btn-primary w-full justify-center py-3.5 text-[15px] tracking-wider"
                            >
                                Đăng nhập với Google
                            </button>
                        )}
                    </div>
                </nav>
            </div>

            {/* Modal xác nhận đăng xuất */}
            {logoutConfirmOpen && (
                <div
                    className="fixed inset-0 z-[70] flex items-center justify-center p-4 backdrop-blur-sm"
                    style={{ background: 'var(--modal-overlay)' }}
                    onClick={() => !loggingOut && setLogoutConfirmOpen(false)}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="logout-confirm-title"
                        className="w-full max-w-sm rounded-xl p-6 shadow-2xl text-center"
                        style={{
                            background: 'var(--modal-surface)',
                            border: '1px solid var(--card-border)',
                            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55), 0 0 28px var(--red-glow)',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3
                            id="logout-confirm-title"
                            className="font-display font-bold text-xl uppercase mb-2"
                            style={{ color: 'var(--text-primary)' }}
                        >
                            Xác nhận đăng xuất?
                        </h3>
                        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                            Bạn có chắc muốn đăng xuất khỏi tài khoản{' '}
                            <strong>{session?.user?.name || session?.user?.email}</strong>?
                        </p>
                        <div className="flex items-center justify-center gap-3">
                            <button
                                type="button"
                                disabled={loggingOut}
                                onClick={() => setLogoutConfirmOpen(false)}
                                className="btn-outline py-2 px-5 text-sm"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                disabled={loggingOut}
                                onClick={() => {
                                    setLoggingOut(true)
                                    void signOut()
                                }}
                                className="btn-primary py-2 px-5 text-sm"
                            >
                                {loggingOut ? 'Đang thoát...' : 'Đăng xuất'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}
