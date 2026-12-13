import type {
    ClashLeaderboardRow,
    MatchDTO,
    MvpLeaderboardRow,
    SurvivalLeaderboardRow,
    SurvivalTeamScore,
} from './types'

/** Bảng điểm hạng Free Fire Sinh tồn (Top 1 -> Top 12) */
export const SURVIVAL_PLACEMENT_POINTS: Record<number, number> = {
    1: 12,
    2: 9,
    3: 8,
    4: 7,
    5: 6,
    6: 5,
    7: 4,
    8: 3,
    9: 2,
    10: 1,
    11: 0,
    12: 0,
}

export function getPlacementPoints(placement: number): number {
    if (!Number.isFinite(placement) || placement < 1 || placement > 12) {
        return 0
    }
    return SURVIVAL_PLACEMENT_POINTS[Math.trunc(placement)] ?? 0
}

export function calculateSurvivalTeam(team: {
    teamName: string
    placement: number
    members: Array<{ name: string; kills: number }>
}): SurvivalTeamScore {
    const cleanMembers = (team.members || []).map((m) => ({
        name: m.name.trim(),
        kills: Math.max(0, Math.trunc(Number(m.kills) || 0)),
    }))
    const totalKills = cleanMembers.reduce((sum, m) => sum + m.kills, 0)
    const placement = Math.max(0, Math.trunc(Number(team.placement) || 0))
    const placementPoints = getPlacementPoints(placement)
    const totalPoints = placementPoints + totalKills

    return {
        teamName: team.teamName.trim(),
        placement,
        placementPoints,
        totalKills,
        totalPoints,
        members: cleanMembers,
    }
}

export function computeSurvivalLeaderboard(matches: MatchDTO[]): SurvivalLeaderboardRow[] {
    const map = new Map<
        string,
        {
            teamName: string
            matchesPlayed: number
            booyahs: number
            totalKills: number
            totalPlacementPoints: number
            totalPoints: number
        }
    >()

    for (const match of matches) {
        if (match.mode !== 'survival' || !match.teams) continue

        for (const rawTeam of match.teams) {
            const team = calculateSurvivalTeam(rawTeam)
            const key = team.teamName.toLowerCase()
            if (!key) continue

            const existing = map.get(key) ?? {
                teamName: team.teamName,
                matchesPlayed: 0,
                booyahs: 0,
                totalKills: 0,
                totalPlacementPoints: 0,
                totalPoints: 0,
            }

            const hasScored = match.status === 'completed' || team.placement > 0 || team.totalKills > 0
            if (hasScored) {
                existing.matchesPlayed += 1
            }
            if (team.placement === 1) {
                existing.booyahs += 1
            }
            existing.totalKills += team.totalKills
            existing.totalPlacementPoints += team.placementPoints
            existing.totalPoints += team.totalPoints

            map.set(key, existing)
        }
    }

    const rows = Array.from(map.values()).sort((a, b) => {
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints
        if (b.totalPlacementPoints !== a.totalPlacementPoints) {
            return b.totalPlacementPoints - a.totalPlacementPoints
        }
        if (b.totalKills !== a.totalKills) return b.totalKills - a.totalKills
        return a.teamName.localeCompare(b.teamName, 'vi')
    })

    return rows.map((row, index) => ({
        rank: index + 1,
        ...row,
    }))
}

export function computeClashLeaderboard(matches: MatchDTO[]): ClashLeaderboardRow[] {
    const map = new Map<
        string,
        {
            teamName: string
            matchesPlayed: number
            wins: number
            losses: number
            roundsWon: number
            roundsLost: number
            points: number
        }
    >()

    const ensureTeam = (name: string) => {
        const clean = name.trim()
        const key = clean.toLowerCase()
        let entry = map.get(key)
        if (!entry) {
            entry = {
                teamName: clean,
                matchesPlayed: 0,
                wins: 0,
                losses: 0,
                roundsWon: 0,
                roundsLost: 0,
                points: 0,
            }
            map.set(key, entry)
        }
        return entry
    }

    for (const match of matches) {
        if (match.mode !== 'clash_squad') continue
        const teamAName = match.teamA?.trim()
        const teamBName = match.teamB?.trim()
        if (!teamAName || !teamBName || teamAName === '-' || teamBName === '-') continue

        const a = ensureTeam(teamAName)
        const b = ensureTeam(teamBName)
        const scoreA = Math.max(0, Math.trunc(Number(match.scoreA) || 0))
        const scoreB = Math.max(0, Math.trunc(Number(match.scoreB) || 0))

        const hasResult = match.status === 'completed' || scoreA > 0 || scoreB > 0
        if (hasResult) {
            a.matchesPlayed += 1
            b.matchesPlayed += 1
            a.roundsWon += scoreA
            a.roundsLost += scoreB
            b.roundsWon += scoreB
            b.roundsLost += scoreA

            if (match.status === 'completed') {
                if (scoreA > scoreB) {
                    a.wins += 1
                    a.points += 3
                    b.losses += 1
                } else if (scoreB > scoreA) {
                    b.wins += 1
                    b.points += 3
                    a.losses += 1
                } else {
                    a.points += 1
                    b.points += 1
                }
            }
        }
    }

    const rows = Array.from(map.values())
        .map((r) => ({
            ...r,
            roundDiff: r.roundsWon - r.roundsLost,
        }))
        .sort((a, b) => {
            if (b.points !== a.points) return b.points - a.points
            if (b.wins !== a.wins) return b.wins - a.wins
            if (b.roundDiff !== a.roundDiff) return b.roundDiff - a.roundDiff
            return b.roundsWon - a.roundsWon
        })

    return rows.map((row, index) => ({
        rank: index + 1,
        ...row,
    }))
}

export function computeMvpLeaderboard(matches: MatchDTO[]): MvpLeaderboardRow[] {
    const map = new Map<
        string,
        {
            playerName: string
            teamName: string
            matchesPlayed: number
            totalKills: number
        }
    >()

    const recordPlayer = (
        rawName: string,
        teamName: string,
        killsValue: number,
        countMatch: boolean
    ) => {
        const cleanName = rawName.trim()
        if (!cleanName) return
        const cleanTeam = teamName.trim()
        const key = cleanName.toLowerCase()
        const kills = Math.max(0, Math.trunc(Number(killsValue) || 0))

        const existing = map.get(key) ?? {
            playerName: cleanName,
            teamName: cleanTeam,
            matchesPlayed: 0,
            totalKills: 0,
        }
        if (cleanTeam && !existing.teamName) {
            existing.teamName = cleanTeam
        }
        if (countMatch) {
            existing.matchesPlayed += 1
        }
        existing.totalKills += kills
        map.set(key, existing)
    }

    for (const match of matches) {
        if (match.mode === 'survival' && match.teams) {
            for (const rawTeam of match.teams) {
                const team = calculateSurvivalTeam(rawTeam)
                const hasScored =
                    match.status === 'completed' || team.placement > 0 || team.totalKills > 0
                for (const m of team.members) {
                    recordPlayer(m.name, team.teamName, m.kills, hasScored)
                }
            }
        } else if (match.mode === 'clash_squad') {
            const scoreA = Math.max(0, Math.trunc(Number(match.scoreA) || 0))
            const scoreB = Math.max(0, Math.trunc(Number(match.scoreB) || 0))
            const membersA = match.membersA || []
            const membersB = match.membersB || []
            const hasScored =
                match.status === 'completed' ||
                scoreA > 0 ||
                scoreB > 0 ||
                membersA.some((m) => (m.kills || 0) > 0) ||
                membersB.some((m) => (m.kills || 0) > 0)

            for (const m of membersA) {
                recordPlayer(m.name, match.teamA?.trim() || '-', m.kills, hasScored)
            }
            for (const m of membersB) {
                recordPlayer(m.name, match.teamB?.trim() || '-', m.kills, hasScored)
            }
        }
    }

    const rows = Array.from(map.values())
        .map((r) => ({
            ...r,
            avgKills:
                r.matchesPlayed > 0
                    ? Number((r.totalKills / r.matchesPlayed).toFixed(2))
                    : 0,
        }))
        .sort((a, b) => {
            if (b.totalKills !== a.totalKills) return b.totalKills - a.totalKills
            if (b.avgKills !== a.avgKills) return b.avgKills - a.avgKills
            if (a.matchesPlayed !== b.matchesPlayed) return a.matchesPlayed - b.matchesPlayed
            return a.playerName.localeCompare(b.playerName, 'vi')
        })

    return rows.map((row, index) => ({
        rank: index + 1,
        ...row,
    }))
}
