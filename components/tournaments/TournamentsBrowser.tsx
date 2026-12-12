'use client'

import { useCallback, useMemo, useState } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import SectionLabel from '@/components/ui/SectionLabel'
import TournamentCard from './TournamentCard'
import TournamentFormModal from './TournamentFormModal'
import { notifyRealtimeUpdate, useRealtimeSync } from '@/hooks/useRealtimeSync'
import { GAME_OPTIONS } from '@/lib/constants'
import type { GameName, TournamentDTO, TournamentStatus, UserRole } from '@/lib/types'

interface TournamentsBrowserProps {
    initialTournaments: TournamentDTO[]
    dbConfigured: boolean
    mode?: 'home' | 'page'
}

const FILTER_TABS: Array<{ key: 'all' | TournamentStatus; label: string }> = [
    { key: 'all', label: 'Tất cả' },
    { key: 'ongoing', label: 'Đang diễn ra' },
    { key: 'upcoming', label: 'Sắp diễn ra' },
    { key: 'completed', label: 'Đã xong' },
]

export default function TournamentsBrowser({
    initialTournaments,
    dbConfigured,
    mode = 'home',
}: TournamentsBrowserProps) {
    const { data: session } = useSession()
    const role = (session?.user?.role || 'user') as UserRole
    const isAdmin = role === 'admin'

    const [tournaments, setTournaments] = useState<TournamentDTO[]>(initialTournaments)
    const [statusFilter, setStatusFilter] = useState<'all' | TournamentStatus>('all')
    const [gameFilter, setGameFilter] = useState<'all' | GameName>('all')
    const [searchQuery, setSearchQuery] = useState('')
    const [createOpen, setCreateOpen] = useState(false)

    const fetchTournaments = useCallback(async () => {
        try {
            const res = await fetch('/api/tournaments', { cache: 'no-store' })
            if (!res.ok) return
            const data = (await res.json()) as { tournaments?: TournamentDTO[] }
            if (Array.isArray(data.tournaments)) {
                setTournaments(data.tournaments)
            }
        } catch {
            // Bỏ qua lỗi mạng tạm thời khi polling
        }
    }, [])

    useRealtimeSync(fetchTournaments, 'tournaments', 12000)

    const visibleTournaments = useMemo(() => {
        const q = searchQuery.trim().toLowerCase()
        return tournaments.filter((t) => {
            if (statusFilter !== 'all' && t.status !== statusFilter) return false
            if (gameFilter !== 'all' && t.game !== gameFilter) return false
            if (q && !t.title.toLowerCase().includes(q) && !t.format.toLowerCase().includes(q)) {
                return false
            }
            return true
        })
    }, [tournaments, statusFilter, gameFilter, searchQuery])

    return (
        <section
            id="tournaments"
            className="section-padding"
            style={{
                background: 'var(--tournaments-bg)',
                borderTop: mode === 'home' ? '1px solid rgba(239, 68, 68, 0.22)' : 'none',
            }}
            aria-label="Các giải đấu"
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* ── Header bar (Ảnh 2) ── */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                    <div>
                        <SectionLabel text="Sự kiện &amp; Giải đấu" />
                        <div className="flex flex-wrap items-center gap-3">
                            <h2
                                className="font-display font-bold text-4xl sm:text-5xl leading-none"
                                style={{ color: 'var(--text-primary)' }}
                            >
                                CÁC GIẢI <span style={{ color: 'var(--red)' }}>ĐẤU</span>
                            </h2>
                            <span
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-display font-bold uppercase tracking-wider"
                                style={{
                                    backgroundColor: 'rgba(22, 163, 74, 0.14)',
                                    color: '#22C55E',
                                    border: '1px solid rgba(34, 197, 94, 0.35)',
                                }}
                            >
                                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                                LIVE • Thời gian thực
                            </span>
                        </div>
                        <p className="mt-2 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
                            Chọn giải đấu để xem chi tiết lịch thi đấu, tỷ số từng trận và bảng xếp hạng tổng.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {mode === 'home' && (
                            <Link href="/tournaments" className="btn-outline py-2.5 px-5 text-sm">
                                Tất cả giải đấu →
                            </Link>
                        )}
                        {isAdmin && (
                            <button
                                onClick={() => setCreateOpen(true)}
                                className="btn-primary py-2.5 px-5 text-sm"
                            >
                                + Tạo giải đấu
                            </button>
                        )}
                    </div>
                </div>

                {/* ── Filter bar (Trạng thái + Game + Tìm kiếm) ── */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
                    <div className="flex flex-wrap items-center gap-2">
                        {FILTER_TABS.map((tab) => {
                            const active = statusFilter === tab.key
                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setStatusFilter(tab.key)}
                                    className="px-4 py-1.5 rounded-full text-xs font-display font-bold uppercase tracking-wider transition-all cursor-pointer"
                                    style={{
                                        backgroundColor: active ? 'var(--red)' : 'var(--bg-card)',
                                        color: active ? '#FFFFFF' : 'var(--text-secondary)',
                                        border: `1px solid ${active ? 'var(--red)' : 'var(--border)'}`,
                                    }}
                                >
                                    {tab.label}
                                </button>
                            )
                        })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setGameFilter('all')}
                            className="px-3 py-1.5 rounded-lg text-xs font-display font-semibold uppercase cursor-pointer"
                            style={{
                                backgroundColor: gameFilter === 'all' ? 'var(--red-glow)' : 'var(--bg-card)',
                                color: gameFilter === 'all' ? 'var(--red)' : 'var(--text-secondary)',
                                border: `1px solid ${gameFilter === 'all' ? 'var(--red)' : 'var(--border)'}`,
                            }}
                        >
                            Tất cả game
                        </button>
                        {GAME_OPTIONS.map((g) => {
                            const active = gameFilter === g.value
                            return (
                                <button
                                    key={g.value}
                                    type="button"
                                    onClick={() => setGameFilter(g.value)}
                                    className="px-3 py-1.5 rounded-lg text-xs font-display font-semibold uppercase cursor-pointer"
                                    style={{
                                        backgroundColor: active ? 'var(--red-glow)' : 'var(--bg-card)',
                                        color: active ? 'var(--red)' : 'var(--text-secondary)',
                                        border: `1px solid ${active ? 'var(--red)' : 'var(--border)'}`,
                                    }}
                                >
                                    {g.label}
                                </button>
                            )
                        })}
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Tìm tên giải..."
                            aria-label="Tìm kiếm giải đấu"
                            className="px-3 py-1.5 rounded-lg text-xs outline-none w-44 sm:w-52"
                            style={{
                                backgroundColor: 'var(--bg-card)',
                                border: '1px solid var(--border-hover)',
                                color: 'var(--text-primary)',
                            }}
                        />
                    </div>
                </div>

                {/* ── Database notice if chưa cấu hình MONGODB_URI ── */}
                {!dbConfigured && (
                    <div
                        className="mb-8 p-6 rounded-xl"
                        style={{
                            backgroundColor: 'var(--bg-card)',
                            border: '1px dashed var(--red)',
                        }}
                    >
                        <h3 className="font-display font-bold text-lg mb-1" style={{ color: 'var(--red)' }}>
                            Chưa kết nối MongoDB
                        </h3>
                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                            Hãy cấu hình biến <code className="px-1.5 py-0.5 rounded bg-black/20">MONGODB_URI</code> trong file{' '}
                            <code className="px-1.5 py-0.5 rounded bg-black/20">.env.local</code> để lưu và đồng bộ dữ liệu giải đấu theo thời gian thực.
                        </p>
                    </div>
                )}

                {/* ── Tournament cards grid ── */}
                {visibleTournaments.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {visibleTournaments.map((tournament) => (
                            <TournamentCard key={tournament._id} tournament={tournament} />
                        ))}
                    </div>
                ) : (
                    <div
                        className="text-center py-16 px-6 rounded-xl"
                        style={{
                            backgroundColor: 'var(--bg-card)',
                            border: '1px solid var(--border)',
                        }}
                    >
                        <div className="text-4xl mb-3">🏆</div>
                        <h3 className="font-display font-bold text-xl mb-1" style={{ color: 'var(--text-primary)' }}>
                            Chưa có giải đấu nào
                        </h3>
                        <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-secondary)' }}>
                            {isAdmin
                                ? 'Nhấn nút "+ Tạo giải đấu" để khởi tạo giải đấu đầu tiên cho CLB.'
                                : 'Các giải đấu mới sẽ xuất hiện tại đây ngay khi Ban Tổ Chức mở giải.'}
                        </p>
                    </div>
                )}
            </div>

            {createOpen && (
                <TournamentFormModal
                    open={createOpen}
                    onClose={() => setCreateOpen(false)}
                    onSaved={() => {
                        setCreateOpen(false)
                        notifyRealtimeUpdate('tournaments')
                        void fetchTournaments()
                    }}
                />
            )}
        </section>
    )
}
