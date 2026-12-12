import mongoose from 'mongoose'
import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectDB, isDatabaseConfigured } from '@/lib/mongodb'
import { TournamentModel } from '@/models/Tournament'
import { MatchModel } from '@/models/Match'
import { requireRole } from '@/lib/auth-helpers'
import { serializeMatch, serializeTournament } from '@/lib/serializers'
import {
    computeClashLeaderboard,
    computeMvpLeaderboard,
    computeSurvivalLeaderboard,
} from '@/lib/scoring'
import type { GameName, RosterTeam, TournamentMode, TournamentStatus } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET(
    _req: Request,
    context: { params: Promise<{ id: string }> }
) {
    const { id } = await context.params
    if (!mongoose.isValidObjectId(id)) {
        return NextResponse.json({ error: 'ID giải đấu không hợp lệ.' }, { status: 400 })
    }

    if (!isDatabaseConfigured()) {
        return NextResponse.json(
            { error: 'MONGODB_URI chưa được cấu hình.' },
            { status: 503 }
        )
    }

    try {
        await connectDB()
        const tournament = await TournamentModel.findById(id).lean()
        if (!tournament) {
            return NextResponse.json({ error: 'Không tìm thấy giải đấu.' }, { status: 404 })
        }

        const matchesRaw = await MatchModel.find({ tournamentId: id })
            .sort({ matchNumber: 1, createdAt: 1 })
            .lean()

        const matches = matchesRaw.map(serializeMatch)
        const serializedTournament = serializeTournament(tournament, matches.length)

        const survivalLeaderboard =
            serializedTournament.mode === 'survival'
                ? computeSurvivalLeaderboard(matches)
                : []
        const clashLeaderboard =
            serializedTournament.mode === 'clash_squad'
                ? computeClashLeaderboard(matches)
                : []

        const mvpLeaderboard = computeMvpLeaderboard(matches)

        return NextResponse.json({
            tournament: serializedTournament,
            matches,
            survivalLeaderboard,
            clashLeaderboard,
            mvpLeaderboard,
        })
    } catch (error) {
        console.error('[GET /api/tournaments/[id]]', error)
        return NextResponse.json(
            { error: 'Không thể tải thông tin giải đấu.' },
            { status: 500 }
        )
    }
}

export async function PATCH(
    req: Request,
    context: { params: Promise<{ id: string }> }
) {
    const authResult = await requireRole(['admin', 'member'])
    if ('error' in authResult) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const { id } = await context.params
    if (!mongoose.isValidObjectId(id)) {
        return NextResponse.json({ error: 'ID giải đấu không hợp lệ.' }, { status: 400 })
    }

    try {
        await connectDB()
        const tournament = await TournamentModel.findById(id)
        if (!tournament) {
            return NextResponse.json({ error: 'Không tìm thấy giải đấu.' }, { status: 404 })
        }

        const body = (await req.json()) as {
            title?: string
            game?: GameName
            format?: string
            mode?: TournamentMode
            status?: TournamentStatus
            themeImage?: string
            bannerImage?: string
            videoUrl?: string
            description?: string
            roster?: RosterTeam[]
            teamRenames?: Array<{ from: string; to: string }>
        }

        if (body.status === 'upcoming') {
            const hasStartedMatch = await MatchModel.exists({
                tournamentId: id,
                status: { $in: ['ongoing', 'completed'] },
            })
            if (hasStartedMatch) {
                return NextResponse.json(
                    {
                        error:
                            'Không thể đặt giải đấu về "Sắp diễn ra" khi đã có trận đấu "Đang diễn ra" hoặc "Đã diễn ra".',
                    },
                    { status: 400 }
                )
            }
        }

        if (body.title !== undefined) tournament.title = body.title.trim()
        if (body.game !== undefined) tournament.game = body.game
        if (body.format !== undefined) tournament.format = body.format.trim()
        if (body.mode !== undefined) tournament.mode = body.mode
        if (body.status !== undefined) tournament.status = body.status
        if (body.themeImage !== undefined) tournament.themeImage = body.themeImage.trim()
        if (body.bannerImage !== undefined) tournament.bannerImage = body.bannerImage.trim()
        if (body.videoUrl !== undefined) tournament.videoUrl = body.videoUrl.trim()
        if (body.description !== undefined) tournament.description = body.description.trim()
        if (Array.isArray(body.roster)) {
            tournament.roster = body.roster
                .filter((t) => t.teamName?.trim())
                .map((t) => ({
                    teamName: t.teamName.trim(),
                    members: (t.members || []).map((m) => m.trim()).filter(Boolean),
                }))
        }

        await tournament.save()

        if (Array.isArray(body.teamRenames) && body.teamRenames.length > 0) {
            const renameMap = new Map<string, string>()
            for (const pair of body.teamRenames) {
                const from = pair.from?.trim().toLowerCase()
                const to = pair.to?.trim()
                if (from && to) renameMap.set(from, to)
            }
            if (renameMap.size > 0) {
                const matches = await MatchModel.find({ tournamentId: id })
                for (const m of matches) {
                    let changed = false
                    if (m.mode === 'survival' && Array.isArray(m.teams)) {
                        for (const team of m.teams) {
                            const nextName = renameMap.get(team.teamName.trim().toLowerCase())
                            if (nextName && nextName !== team.teamName) {
                                team.teamName = nextName
                                changed = true
                            }
                        }
                        if (changed) m.markModified('teams')
                    } else if (m.mode === 'clash_squad') {
                        if (m.teamA) {
                            const nextA = renameMap.get(m.teamA.trim().toLowerCase())
                            if (nextA && nextA !== m.teamA) {
                                m.teamA = nextA
                                changed = true
                            }
                        }
                        if (m.teamB) {
                            const nextB = renameMap.get(m.teamB.trim().toLowerCase())
                            if (nextB && nextB !== m.teamB) {
                                m.teamB = nextB
                                changed = true
                            }
                        }
                    }
                    if (changed) {
                        await m.save()
                    }
                }
            }
        }

        const matchCount = await MatchModel.countDocuments({ tournamentId: id })
        revalidatePath('/')
        revalidatePath('/tournaments')
        revalidatePath(`/tournaments/${id}`)
        revalidatePath('/manage')
        return NextResponse.json({
            tournament: serializeTournament(tournament.toObject(), matchCount),
        })
    } catch (error) {
        console.error('[PATCH /api/tournaments/[id]]', error)
        return NextResponse.json(
            { error: 'Lỗi khi cập nhật giải đấu.' },
            { status: 500 }
        )
    }
}

export async function DELETE(
    _req: Request,
    context: { params: Promise<{ id: string }> }
) {
    const authResult = await requireRole(['admin'])
    if ('error' in authResult) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const { id } = await context.params
    if (!mongoose.isValidObjectId(id)) {
        return NextResponse.json({ error: 'ID giải đấu không hợp lệ.' }, { status: 400 })
    }

    try {
        await connectDB()
        await Promise.all([
            MatchModel.deleteMany({ tournamentId: id }),
            TournamentModel.findByIdAndDelete(id),
        ])
        revalidatePath('/')
        revalidatePath('/tournaments')
        revalidatePath(`/tournaments/${id}`)
        revalidatePath('/manage')
        return NextResponse.json({ deleted: true })
    } catch (error) {
        console.error('[DELETE /api/tournaments/[id]]', error)
        return NextResponse.json(
            { error: 'Lỗi khi xóa giải đấu.' },
            { status: 500 }
        )
    }
}
