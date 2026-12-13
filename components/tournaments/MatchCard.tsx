import { MAP_IMAGE_LOOKUP } from '@/lib/constants'
import { getClashTeamDisplayName, getMatchDisplayName } from '@/lib/match-utils'
import { MatchStatusBadge } from './StatusBadge'
import type { MatchDTO } from '@/lib/types'

interface MatchCardProps {
    match: MatchDTO
    canManage: boolean
    onViewDetails?: (match: MatchDTO) => void
    onUpdateScore: (match: MatchDTO) => void
    onEdit: (match: MatchDTO) => void
    onDelete: (match: MatchDTO) => void
}

export default function MatchCard({
    match,
    canManage,
    onViewDetails,
    onUpdateScore,
    onEdit,
    onDelete,
}: MatchCardProps) {
    const matchName = getMatchDisplayName(match)

    if (match.mode === 'survival') {
        const mapImg = MAP_IMAGE_LOOKUP[match.map] || '/images/maps/dao-quan-su.jpg'
        const teamCount = match.teams?.length ?? 0

        return (
            <article
                className="rounded-xl overflow-hidden flex flex-col card-hover backdrop-blur-md"
                style={{
                    background: 'var(--card-surface)',
                    border: '1px solid var(--card-border)',
                }}
            >
                {/* Ảnh Map + Tag trạng thái (Ảnh 4) */}
                <button
                    type="button"
                    aria-label={`Xem bảng điểm ${matchName}`}
                    className="relative block aspect-[16/9] w-full overflow-hidden text-left cursor-pointer"
                    onClick={() => onViewDetails?.(match)}
                >
                    <img
                        src={mapImg}
                        alt={match.map}
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                    <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            background: 'linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.72) 100%)',
                        }}
                    />
                    <div className="absolute top-3 right-3">
                        <MatchStatusBadge status={match.status} />
                    </div>
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                        <div className="min-w-0 pr-2">
                            <div className="font-display font-bold text-2xl text-white leading-none truncate">
                                {matchName}
                            </div>
                            <div className="text-xs text-zinc-300 mt-1">
                                Map: {match.map}
                            </div>
                        </div>
                        <span
                            className="text-[11px] px-2 py-0.5 rounded font-medium"
                            style={{ backgroundColor: 'rgba(0,0,0,0.65)', color: '#E4E4E7' }}
                        >
                            {teamCount} team • {match.playerCount || 48} người
                        </span>
                    </div>
                </button>

                {/* Action bar */}
                <div
                    className="p-3.5 flex flex-wrap items-center justify-between gap-2 mt-auto"
                    style={{
                        background: 'var(--card-sub-surface)',
                        borderTop: '1px solid var(--card-border)',
                    }}
                >
                    <button
                        type="button"
                        onClick={() => onViewDetails?.(match)}
                        className="text-xs font-display font-semibold uppercase tracking-wider cursor-pointer hover:underline"
                        style={{ color: 'var(--text-secondary)' }}
                    >
                        Xem bảng điểm →
                    </button>

                    {canManage && (
                        <div className="flex items-center gap-1.5">
                            {match.status !== 'upcoming' && (
                                <button
                                    type="button"
                                    onClick={() => onUpdateScore(match)}
                                    className="px-2.5 py-1 rounded text-xs font-display font-bold uppercase text-white cursor-pointer"
                                    style={{ backgroundColor: '#16A34A' }}
                                >
                                    Cập nhật
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => onEdit(match)}
                                className="px-2.5 py-1 rounded text-xs font-display font-semibold uppercase cursor-pointer"
                                style={{
                                    border: '1px solid var(--border-hover)',
                                    color: 'var(--text-primary)',
                                }}
                            >
                                Sửa
                            </button>
                            <button
                                type="button"
                                onClick={() => onDelete(match)}
                                className="px-2.5 py-1 rounded text-xs font-display font-semibold uppercase cursor-pointer"
                                style={{
                                    border: '1px solid rgba(239,68,68,0.4)',
                                    color: 'var(--red)',
                                }}
                            >
                                Xóa
                            </button>
                        </div>
                    )}
                </div>
            </article>
        )
    }

    // Chế độ Tử chiến / Liên Quân Mobile (Ảnh 5)
    const bestOf = match.bestOf || 3
    const scoreA = match.scoreA ?? 0
    const scoreB = match.scoreB ?? 0
    const games = match.games || []
    const isMultiGame = bestOf > 1

    return (
        <article
            className="rounded-xl overflow-hidden flex flex-col justify-between card-hover backdrop-blur-md"
            style={{
                background: 'var(--card-surface)',
                border: '1px solid var(--card-border)',
            }}
        >
            {/* Header: Best of + Tên trận + Tag trạng thái */}
            <div className="px-4 pt-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                    <span
                        className="px-2.5 py-1 rounded text-xs font-display font-bold uppercase tracking-wider shrink-0"
                        style={{
                            backgroundColor: 'var(--red-glow)',
                            color: 'var(--red)',
                            border: '1px solid var(--red)',
                        }}
                    >
                        BO{bestOf}
                    </span>
                    <span
                        className="text-xs font-display font-bold uppercase truncate"
                        style={{ color: 'var(--text-primary)' }}
                        title={matchName}
                    >
                        {matchName}
                    </span>
                </div>
                <MatchStatusBadge status={match.status} />
            </div>

            {/* Score & Teams (click to open match detail & games) */}
            <button
                type="button"
                onClick={() => onViewDetails?.(match)}
                aria-label={`Xem chi tiết ${matchName}`}
                className="px-4 py-5 text-center w-full cursor-pointer transition-opacity hover:opacity-95"
            >
                <div className="flex items-center justify-center gap-5 mb-3">
                    <span
                        className="font-display font-bold text-5xl leading-none tabular-nums"
                        style={{ color: scoreA >= scoreB ? 'var(--text-primary)' : 'var(--text-muted)' }}
                    >
                        {scoreA}
                    </span>
                    <span className="font-display font-bold text-2xl" style={{ color: 'var(--red)' }}>
                        —
                    </span>
                    <span
                        className="font-display font-bold text-5xl leading-none tabular-nums"
                        style={{ color: scoreB >= scoreA ? 'var(--text-primary)' : 'var(--text-muted)' }}
                    >
                        {scoreB}
                    </span>
                </div>

                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm sm:text-base font-display font-bold">
                    <span className="truncate text-right" style={{ color: 'var(--text-primary)' }}>
                        {getClashTeamDisplayName(match.teamA)}
                    </span>
                    <span className="text-xs uppercase px-1.5" style={{ color: 'var(--red)' }}>
                        vs
                    </span>
                    <span className="truncate text-left" style={{ color: 'var(--text-primary)' }}>
                        {getClashTeamDisplayName(match.teamB)}
                    </span>
                </div>

                {games.length > 0 && (
                    <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                        {games.map((g) => (
                            <span
                                key={`pill-${g.gameNumber}`}
                                className="px-2 py-0.5 rounded text-[10px] font-medium"
                                style={{
                                    background: 'var(--card-sub-surface)',
                                    border: '1px solid var(--border)',
                                    color: 'var(--text-secondary)',
                                }}
                            >
                                G{g.gameNumber}: {g.map} ({g.scoreA}-{g.scoreB})
                            </span>
                        ))}
                    </div>
                )}
            </button>

            {/* Bottom: Map / Game summary + Actions */}
            <div
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-2"
                style={{
                    background: 'var(--card-sub-surface)',
                    borderTop: '1px solid var(--card-border)',
                }}
            >
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        type="button"
                        onClick={() => onViewDetails?.(match)}
                        className="text-xs font-display font-semibold uppercase tracking-wider cursor-pointer hover:underline shrink-0"
                        style={{ color: 'var(--text-secondary)' }}
                    >
                        {isMultiGame ? `Game đấu (${games.length}/${bestOf}) →` : `🗺️ ${games[0]?.map || match.map}`}
                    </button>
                </div>

                {canManage && (
                    <div className="flex items-center gap-1.5">
                        {isMultiGame ? (
                            <button
                                type="button"
                                onClick={() => onViewDetails?.(match)}
                                className="px-2.5 py-1 rounded text-xs font-display font-bold uppercase text-white cursor-pointer"
                                style={{ backgroundColor: '#16A34A' }}
                            >
                                Game đấu
                            </button>
                        ) : (
                            match.status !== 'upcoming' && (
                                <button
                                    type="button"
                                    onClick={() => onUpdateScore(match)}
                                    className="px-2.5 py-1 rounded text-xs font-display font-bold uppercase text-white cursor-pointer"
                                    style={{ backgroundColor: '#16A34A' }}
                                >
                                    Cập nhật
                                </button>
                            )
                        )}
                        <button
                            type="button"
                            onClick={() => onEdit(match)}
                            className="px-2.5 py-1 rounded text-xs font-display font-semibold uppercase cursor-pointer"
                            style={{
                                border: '1px solid var(--border-hover)',
                                color: 'var(--text-primary)',
                            }}
                        >
                            Sửa
                        </button>
                        <button
                            type="button"
                            onClick={() => onDelete(match)}
                            className="px-2.5 py-1 rounded text-xs font-display font-semibold uppercase cursor-pointer"
                            style={{
                                border: '1px solid rgba(239,68,68,0.4)',
                                color: 'var(--red)',
                            }}
                        >
                            Xóa
                        </button>
                    </div>
                )}
            </div>
        </article>
    )
}
