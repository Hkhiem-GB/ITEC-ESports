import type { ClashGame, MatchDTO, SurvivalMemberScore } from './types'

/** Returns custom match name when set, falling back to "Trận {matchNumber}". */
export function getMatchDisplayName(
    match: Pick<MatchDTO, 'matchName' | 'matchNumber'>
): string {
    const custom = match.matchName?.trim()
    return custom || `Trận ${match.matchNumber}`
}

/** Returns clean team name or "-" when team is not yet assigned (none). */
export function getClashTeamDisplayName(name?: string): string {
    const clean = name?.trim()
    if (!clean || clean === '-') return '-'
    return clean
}

/** Normalizes raw team input, storing empty string when unset or "-". */
export function normalizeOptionalTeamName(name?: string): string {
    const clean = name?.trim() || ''
    return clean === '-' ? '' : clean
}

/** Sums player kills across all clash games while preserving player order. */
export function aggregateClashGameMembers(
    games: ClashGame[],
    side: 'A' | 'B',
    fallbackMembers: SurvivalMemberScore[] = []
): SurvivalMemberScore[] {
    const map = new Map<string, SurvivalMemberScore>()

    const addPlayer = (name: string, kills: number) => {
        const clean = name.trim()
        if (!clean) return
        const key = clean.toLowerCase()
        const existing = map.get(key)
        const safeKills = Math.max(0, Math.trunc(Number(kills) || 0))
        if (existing) {
            existing.kills += safeKills
        } else {
            map.set(key, { name: clean, kills: safeKills })
        }
    }

    for (const game of games) {
        const list = side === 'A' ? game.membersA || [] : game.membersB || []
        for (const m of list) {
            addPlayer(m.name, m.kills)
        }
    }

    if (map.size === 0) {
        return fallbackMembers.map((m) => ({ name: m.name, kills: 0 }))
    }

    return Array.from(map.values())
}

/** Computes overall series wins (scoreA, scoreB) from completed games. */
export function computeClashSeriesScore(games: ClashGame[]): {
    scoreA: number
    scoreB: number
} {
    let scoreA = 0
    let scoreB = 0
    for (const g of games) {
        if (g.status !== 'completed') continue
        if (g.scoreA > g.scoreB) scoreA += 1
        else if (g.scoreB > g.scoreA) scoreB += 1
    }
    return { scoreA, scoreB }
}
