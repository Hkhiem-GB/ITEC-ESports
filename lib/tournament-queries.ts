import mongoose from 'mongoose'
import { connectDB, isDatabaseConfigured } from './mongodb'
import { TournamentModel } from '@/models/Tournament'
import { MatchModel } from '@/models/Match'
import { serializeMatch, serializeTournament } from './serializers'
import {
    computeClashLeaderboard,
    computeMvpLeaderboard,
    computeSurvivalLeaderboard,
} from './scoring'

export async function getAllTournamentsData() {
    if (!isDatabaseConfigured()) {
        return { tournaments: [], dbConfigured: false }
    }

    try {
        await connectDB()
        const [tournaments, matchCounts] = await Promise.all([
            TournamentModel.find()
                .select('-roster -description')
                .sort({ createdAt: -1 })
                .lean(),
            MatchModel.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
                { $group: { _id: '$tournamentId', count: { $sum: 1 } } },
            ]),
        ])

        const countMap = new Map<string, number>()
        for (const item of matchCounts) {
            countMap.set(item._id.toString(), item.count)
        }

        const serialized = tournaments
            .map((t) => serializeTournament(t, countMap.get(t._id.toString()) ?? 0))
            .sort(
                (a, b) =>
                    new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
            )

        return { tournaments: serialized, dbConfigured: true }
    } catch (error) {
        console.error('[getAllTournamentsData]', error)
        return { tournaments: [], dbConfigured: true }
    }
}

export async function getTournamentDetailData(id: string) {
    if (!isDatabaseConfigured() || !mongoose.isValidObjectId(id)) {
        return null
    }

    try {
        await connectDB()
        const tournament = await TournamentModel.findById(id).lean()
        if (!tournament) return null

        const matchesRaw = await MatchModel.find({ tournamentId: id })
            .sort({ matchNumber: 1, createdAt: 1 })
            .lean()

        const matches = matchesRaw.map(serializeMatch)
        const serializedTournament = serializeTournament(tournament, matches.length)

        return {
            tournament: serializedTournament,
            matches,
            survivalLeaderboard:
                serializedTournament.mode === 'survival'
                    ? computeSurvivalLeaderboard(matches)
                    : [],
            clashLeaderboard:
                serializedTournament.mode === 'clash_squad'
                    ? computeClashLeaderboard(matches)
                    : [],
            mvpLeaderboard: computeMvpLeaderboard(matches),
        }
    } catch (error) {
        console.error('[getTournamentDetailData]', error)
        return null
    }
}
