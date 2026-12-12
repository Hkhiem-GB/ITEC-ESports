import Image from 'next/image'
import Link from 'next/link'
import { GAME_LOGO_LOOKUP } from '@/lib/constants'
import { TournamentStatusBadge } from './StatusBadge'
import type { TournamentDTO } from '@/lib/types'

function formatCreatedDate(iso?: string): string {
    if (!iso) return '—'
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return '—'
    return new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'Asia/Ho_Chi_Minh',
    }).format(d)
}

export default function TournamentCard({ tournament }: { tournament: TournamentDTO }) {
    const modeLabel = tournament.mode === 'survival' ? 'Sinh tồn' : 'Tử chiến'
    const gameLogo = GAME_LOGO_LOOKUP[tournament.game] || '/icons/free-fire-logo.jpg'
    const createdDate = formatCreatedDate(tournament.createdAt)

    return (
        <Link
            href={`/tournaments/${tournament._id}`}
            prefetch={true}
            className="group block rounded-xl overflow-hidden card-hover"
            style={{
                background: 'var(--card-surface)',
                border: '1.5px solid var(--card-border-strong)',
                boxShadow: '0 8px 26px rgba(0, 0, 0, 0.24)',
            }}
        >
            {/* Theme image + top-right status tag */}
            <div className="relative aspect-[16/9] w-full overflow-hidden" style={{ background: 'var(--bg-secondary)' }}>
                <img
                    src={tournament.themeImage || tournament.bannerImage || '/images/tournaments/ff-theme.svg'}
                    alt={tournament.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background: 'linear-gradient(180deg, rgba(0,0,0,0.25) 0%, transparent 45%, rgba(0,0,0,0.65) 100%)',
                    }}
                />
                <div className="absolute top-3 right-3 z-10">
                    <TournamentStatusBadge status={tournament.status} />
                </div>
                <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2">
                    <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-display font-bold uppercase tracking-wider"
                        style={{
                            backgroundColor: 'rgba(10,10,10,0.84)',
                            color: '#FAFAFA',
                            border: '1px solid rgba(255,255,255,0.16)',
                        }}
                    >
                        <Image
                            src={gameLogo}
                            alt={tournament.game}
                            width={18}
                            height={18}
                            className="w-4.5 h-4.5 rounded-sm object-cover shrink-0"
                        />
                        {tournament.game}
                    </span>
                </div>
            </div>

            {/* Card body */}
            <div className="p-5">
                <h3
                    className="font-display font-bold text-xl leading-snug mb-2 line-clamp-1 group-hover:text-[var(--red)] transition-colors"
                    style={{ color: 'var(--text-primary)' }}
                >
                    {tournament.title}
                </h3>

                <div className="flex items-start justify-between gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <div className="flex flex-wrap items-center gap-2">
                        <span
                            className="px-2 py-0.5 rounded font-medium"
                            style={{
                                background: 'var(--card-sub-surface)',
                                border: '1px solid var(--card-border)',
                            }}
                        >
                            {tournament.format}
                        </span>
                        <span
                            className="px-2 py-0.5 rounded font-medium"
                            style={{
                                backgroundColor: 'var(--red-glow)',
                                color: 'var(--red)',
                            }}
                        >
                            {modeLabel}
                        </span>
                    </div>
                    <div className="text-right shrink-0 leading-tight">
                        <div className="font-medium" style={{ color: 'var(--text-secondary)' }}>
                            {tournament.matchCount ?? 0} trận
                        </div>
                        <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                            Ngày tạo: {createdDate}
                        </div>
                    </div>
                </div>
            </div>
        </Link>
    )
}
