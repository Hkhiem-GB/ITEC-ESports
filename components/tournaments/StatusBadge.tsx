import { MATCH_STATUS_META, TOURNAMENT_STATUS_META } from '@/lib/constants'
import type { MatchStatus, TournamentStatus } from '@/lib/types'

export function TournamentStatusBadge({ status }: { status: TournamentStatus }) {
    const meta = TOURNAMENT_STATUS_META[status] ?? TOURNAMENT_STATUS_META.upcoming
    return (
        <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-display font-bold tracking-wider uppercase shadow-md"
            style={{
                backgroundColor: meta.badgeBg,
                color: meta.badgeText,
                border: `1px solid ${meta.badgeBorder}`,
            }}
        >
            {status === 'ongoing' && (
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            )}
            {meta.label}
        </span>
    )
}

export function MatchStatusBadge({ status }: { status: MatchStatus }) {
    const meta = MATCH_STATUS_META[status] ?? MATCH_STATUS_META.upcoming
    return (
        <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-display font-bold tracking-wider uppercase shadow-md"
            style={{
                backgroundColor: meta.badgeBg,
                color: meta.badgeText,
                border: `1px solid ${meta.badgeBorder}`,
            }}
        >
            {status === 'ongoing' && (
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            )}
            {meta.label}
        </span>
    )
}
