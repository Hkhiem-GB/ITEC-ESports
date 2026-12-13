import mongoose from 'mongoose'
import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectDB } from '@/lib/mongodb'
import { MatchModel } from '@/models/Match'
import { TournamentModel } from '@/models/Tournament'
import { requireRole } from '@/lib/auth-helpers'
import { serializeMatch } from '@/lib/serializers'
import { calculateSurvivalTeam } from '@/lib/scoring'
import {
    aggregateClashGameMembers,
    computeClashSeriesScore,
    normalizeOptionalTeamName,
} from '@/lib/match-utils'
import { FREE_FIRE_MAPS } from '@/lib/constants'
import type { ClashGame, FreeFireMap, MatchStatus, SurvivalTeamScore } from '@/lib/types'

const VALID_MAPS = new Set<string>(FREE_FIRE_MAPS.map((m) => m.name))

export async function PATCH(
    req: Request,
    context: { params: Promise<{ matchId: string }> }
) {
    const authResult = await requireRole(['admin', 'member'])
    if ('error' in authResult) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const { matchId } = await context.params
    if (!mongoose.isValidObjectId(matchId)) {
        return NextResponse.json({ error: 'ID trận đấu không hợp lệ.' }, { status: 400 })
    }

    try {
        await connectDB()
        const match = await MatchModel.findById(matchId)
        if (!match) {
            return NextResponse.json({ error: 'Không tìm thấy trận đấu.' }, { status: 404 })
        }

        const body = (await req.json()) as {
            matchNumber?: number
            matchName?: string
            map?: FreeFireMap
            status?: MatchStatus
            playerCount?: number
            teams?: Array<
                | SurvivalTeamScore
                | { teamName: string; placement?: number; members: Array<{ name: string; kills?: number } | string> }
            >
            bestOf?: number
            teamA?: string
            teamB?: string
            scoreA?: number
            scoreB?: number
            membersA?: Array<{ name: string; kills?: number } | string>
            membersB?: Array<{ name: string; kills?: number } | string>
            games?: Array<{
                gameNumber?: number
                map: FreeFireMap
                status?: MatchStatus
                scoreA?: number
                scoreB?: number
                membersA?: Array<{ name: string; kills?: number } | string>
                membersB?: Array<{ name: string; kills?: number } | string>
            }>
        }

        const nextStatus = body.status ?? match.status
        const parentTournament = await TournamentModel.findById(match.tournamentId).lean()
        if (parentTournament?.status === 'upcoming' && nextStatus !== 'upcoming') {
            return NextResponse.json(
                {
                    error:
                        'Giải đấu đang ở trạng thái "Sắp diễn ra", trạng thái trận đấu không thể là "Đang diễn ra" hoặc "Đã diễn ra".',
                },
                { status: 400 }
            )
        }
        const hasClashMemberKill = (
            raw: Array<{ name: string; kills?: number } | string> | undefined
        ) =>
            Array.isArray(raw) &&
            raw.some((m) => typeof m !== 'string' && Number(m.kills) > 0)

        const hasGameScoreOrNonUpcoming =
            Array.isArray(body.games) &&
            body.games.some(
                (g) =>
                    (g.status && g.status !== 'upcoming') ||
                    Number(g.scoreA) > 0 ||
                    Number(g.scoreB) > 0 ||
                    hasClashMemberKill(g.membersA) ||
                    hasClashMemberKill(g.membersB)
            )

        const isScoreUpdateRequest =
            body.scoreA !== undefined ||
            body.scoreB !== undefined ||
            hasClashMemberKill(body.membersA) ||
            hasClashMemberKill(body.membersB) ||
            hasGameScoreOrNonUpcoming ||
            (match.mode === 'survival' &&
                Array.isArray(body.teams) &&
                body.teams.some(
                    (t) =>
                        ('placement' in t && Number(t.placement) > 0) ||
                        (t.members || []).some(
                            (m) => typeof m !== 'string' && Number(m.kills) > 0
                        )
                ))

        if (nextStatus === 'upcoming' && isScoreUpdateRequest) {
            return NextResponse.json(
                { error: 'Trận đấu đang ở trạng thái "Sắp diễn ra", không thể cập nhật kết quả.' },
                { status: 400 }
            )
        }

        if (body.matchNumber !== undefined && body.matchNumber > 0) {
            match.matchNumber = Math.trunc(body.matchNumber)
        }
        if (body.matchName !== undefined) {
            match.matchName = body.matchName.trim() || `Trận ${match.matchNumber}`
        }
        if (body.map !== undefined) {
            if (!VALID_MAPS.has(body.map)) {
                return NextResponse.json({ error: 'Map không hợp lệ.' }, { status: 400 })
            }
            match.map = body.map
        }
        if (body.status !== undefined) {
            match.status = body.status
        }

        if (match.mode === 'survival') {
            if (body.playerCount !== undefined && body.playerCount > 0) {
                match.playerCount = Math.trunc(body.playerCount)
            }
            if (Array.isArray(body.teams)) {
                const seenTops = new Set<number>()
                for (const t of body.teams) {
                    const p = 'placement' in t ? Math.trunc(Number(t.placement) || 0) : 0
                    if (p >= 1 && p <= 12) {
                        if (seenTops.has(p)) {
                            return NextResponse.json(
                                { error: `Thứ hạng Top ${p} bị trùng. Mỗi Top chỉ dành cho 1 đội.` },
                                { status: 400 }
                            )
                        }
                        seenTops.add(p)
                    }
                }

                match.teams = body.teams
                    .filter((t) => t.teamName?.trim())
                    .map((t) =>
                        calculateSurvivalTeam({
                            teamName: t.teamName,
                            placement: 'placement' in t ? Number(t.placement) || 0 : 0,
                            members: (t.members || []).map((m) =>
                                typeof m === 'string'
                                    ? { name: m, kills: 0 }
                                    : { name: m.name, kills: Number(m.kills) || 0 }
                            ),
                        })
                    )
                match.markModified('teams')
            }
        } else {
            if (body.bestOf !== undefined && body.bestOf > 0) {
                match.bestOf = Math.trunc(body.bestOf)
            }
            if (body.teamA !== undefined) match.teamA = normalizeOptionalTeamName(body.teamA)
            if (body.teamB !== undefined) match.teamB = normalizeOptionalTeamName(body.teamB)
            if (body.scoreA !== undefined) {
                match.scoreA = Math.max(0, Math.trunc(Number(body.scoreA) || 0))
            }
            if (body.scoreB !== undefined) {
                match.scoreB = Math.max(0, Math.trunc(Number(body.scoreB) || 0))
            }
            const parseClashMembers = (
                raw: Array<{ name: string; kills?: number } | string>
            ) =>
                raw
                    .map((m) =>
                        typeof m === 'string'
                            ? { name: m.trim(), kills: 0 }
                            : {
                                  name: m.name.trim(),
                                  kills: Math.max(0, Math.trunc(Number(m.kills) || 0)),
                              }
                    )
                    .filter((m) => m.name)
            if (Array.isArray(body.membersA)) {
                match.membersA = parseClashMembers(body.membersA)
                match.markModified('membersA')
            }
            if (Array.isArray(body.membersB)) {
                match.membersB = parseClashMembers(body.membersB)
                match.markModified('membersB')
            }

            // Đồng bộ map cho Game 1 khi sửa trực tiếp trận BO1
            if (
                body.map !== undefined &&
                !Array.isArray(body.games) &&
                (match.bestOf ?? 1) === 1 &&
                Array.isArray(match.games) &&
                match.games.length === 1
            ) {
                match.games[0].map = body.map
                match.markModified('games')
            }

            if (Array.isArray(body.games)) {
                const maxBestOf = match.bestOf ?? 3
                if (body.games.length > maxBestOf) {
                    return NextResponse.json(
                        {
                            error: `Số lượng game đấu (${body.games.length}) vượt quá thể thức BO${maxBestOf}.`,
                        },
                        { status: 400 }
                    )
                }

                const seenMaps = new Set<string>()
                const enforceDistinctMaps = body.games.length <= FREE_FIRE_MAPS.length
                const normalizedGames: ClashGame[] = []

                for (let idx = 0; idx < body.games.length; idx++) {
                    const g = body.games[idx]
                    if (!VALID_MAPS.has(g.map)) {
                        return NextResponse.json(
                            { error: `Bản đồ ở Game ${idx + 1} không hợp lệ.` },
                            { status: 400 }
                        )
                    }
                    if (enforceDistinctMaps && seenMaps.has(g.map)) {
                        return NextResponse.json(
                            {
                                error: `Bản đồ "${g.map}" bị trùng. Mỗi game trong trận đấu nên thi đấu ở một bản đồ khác nhau.`,
                            },
                            { status: 400 }
                        )
                    }
                    seenMaps.add(g.map)

                    const gameStatus: MatchStatus = g.status || 'upcoming'
                    if (parentTournament?.status === 'upcoming' && gameStatus !== 'upcoming') {
                        return NextResponse.json(
                            {
                                error:
                                    'Giải đấu đang ở trạng thái "Sắp diễn ra", game đấu chỉ có thể ở trạng thái "Sắp diễn ra".',
                            },
                            { status: 400 }
                        )
                    }

                    const gMembersA = Array.isArray(g.membersA)
                        ? parseClashMembers(g.membersA)
                        : (match.membersA || []).map((m) => ({ name: m.name, kills: 0 }))
                    const gMembersB = Array.isArray(g.membersB)
                        ? parseClashMembers(g.membersB)
                        : (match.membersB || []).map((m) => ({ name: m.name, kills: 0 }))

                    normalizedGames.push({
                        gameNumber: idx + 1,
                        map: g.map,
                        status: gameStatus,
                        scoreA: Math.max(0, Math.trunc(Number(g.scoreA) || 0)),
                        scoreB: Math.max(0, Math.trunc(Number(g.scoreB) || 0)),
                        membersA: gMembersA,
                        membersB: gMembersB,
                    })
                }

                match.games = normalizedGames
                match.markModified('games')

                if (normalizedGames.length > 0) {
                    match.map = normalizedGames[0].map
                    const series = computeClashSeriesScore(normalizedGames)
                    match.scoreA = series.scoreA
                    match.scoreB = series.scoreB
                    match.membersA = aggregateClashGameMembers(
                        normalizedGames,
                        'A',
                        match.membersA || []
                    )
                    match.membersB = aggregateClashGameMembers(
                        normalizedGames,
                        'B',
                        match.membersB || []
                    )
                    match.markModified('membersA')
                    match.markModified('membersB')
                } else {
                    match.scoreA = 0
                    match.scoreB = 0
                    match.membersA = (match.membersA || []).map((m) => ({ name: m.name, kills: 0 }))
                    match.membersB = (match.membersB || []).map((m) => ({ name: m.name, kills: 0 }))
                    match.markModified('membersA')
                    match.markModified('membersB')
                }
            }
        }

        await match.save()
        const tid = match.tournamentId.toString()
        revalidatePath('/')
        revalidatePath('/tournaments')
        revalidatePath(`/tournaments/${tid}`)
        return NextResponse.json({ match: serializeMatch(match.toObject()) })
    } catch (error) {
        console.error('[PATCH /api/matches/[matchId]]', error)
        return NextResponse.json(
            { error: 'Lỗi khi cập nhật trận đấu.' },
            { status: 500 }
        )
    }
}

export async function DELETE(
    _req: Request,
    context: { params: Promise<{ matchId: string }> }
) {
    const authResult = await requireRole(['admin', 'member'])
    if ('error' in authResult) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const { matchId } = await context.params
    if (!mongoose.isValidObjectId(matchId)) {
        return NextResponse.json({ error: 'ID trận đấu không hợp lệ.' }, { status: 400 })
    }

    try {
        await connectDB()
        const deleted = await MatchModel.findByIdAndDelete(matchId)
        revalidatePath('/')
        revalidatePath('/tournaments')
        if (deleted?.tournamentId) {
            revalidatePath(`/tournaments/${deleted.tournamentId.toString()}`)
        }
        return NextResponse.json({ deleted: true })
    } catch (error) {
        console.error('[DELETE /api/matches/[matchId]]', error)
        return NextResponse.json(
            { error: 'Lỗi khi xóa trận đấu.' },
            { status: 500 }
        )
    }
}
