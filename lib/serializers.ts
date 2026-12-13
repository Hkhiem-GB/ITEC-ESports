import type { IMatch } from '@/models/Match'
import type { ITournament } from '@/models/Tournament'
import type { IUser } from '@/models/User'
import type { AppUser, MatchDTO, TournamentDTO } from './types'

export function serializeUser(doc: IUser): AppUser {
    return {
        _id: doc._id.toString(),
        name: doc.name,
        email: doc.email,
        image: doc.image || '',
        role: doc.role,
        createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
    }
}

export function serializeTournament(
    doc: ITournament,
    matchCount?: number
): TournamentDTO {
    return {
        _id: doc._id.toString(),
        title: doc.title,
        game: doc.game,
        format: doc.format,
        mode: doc.mode,
        status: doc.status,
        themeImage: doc.themeImage,
        bannerImage: doc.bannerImage,
        videoUrl: doc.videoUrl || '',
        description: doc.description || '',
        roster: (doc.roster || []).map((t) => ({
            teamName: t.teamName,
            members: [...(t.members || [])],
        })),
        matchCount,
        createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
    }
}

export function serializeMatch(doc: IMatch): MatchDTO {
    return {
        _id: doc._id.toString(),
        tournamentId: doc.tournamentId.toString(),
        matchNumber: doc.matchNumber,
        matchName: doc.matchName || '',
        mode: doc.mode,
        map: doc.map,
        status: doc.status,
        playerCount: doc.playerCount,
        teams: (doc.teams || []).map((t) => ({
            teamName: t.teamName,
            placement: t.placement,
            placementPoints: t.placementPoints,
            totalKills: t.totalKills,
            totalPoints: t.totalPoints,
            members: (t.members || []).map((m) => ({
                name: m.name,
                kills: m.kills,
            })),
        })),
        bestOf: doc.bestOf,
        teamA: doc.teamA,
        teamB: doc.teamB,
        scoreA: doc.scoreA ?? 0,
        scoreB: doc.scoreB ?? 0,
        membersA: (doc.membersA || []).map((m) => ({
            name: m.name,
            kills: m.kills ?? 0,
        })),
        membersB: (doc.membersB || []).map((m) => ({
            name: m.name,
            kills: m.kills ?? 0,
        })),
        games: (doc.games || []).map((g, idx) => ({
            gameNumber: g.gameNumber ?? idx + 1,
            map: g.map,
            status: g.status ?? 'upcoming',
            scoreA: g.scoreA ?? 0,
            scoreB: g.scoreB ?? 0,
            membersA: (g.membersA || []).map((m) => ({
                name: m.name,
                kills: m.kills ?? 0,
            })),
            membersB: (g.membersB || []).map((m) => ({
                name: m.name,
                kills: m.kills ?? 0,
            })),
        })),
        createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
    }
}
