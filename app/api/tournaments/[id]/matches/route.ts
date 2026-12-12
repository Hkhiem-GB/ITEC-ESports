import mongoose from 'mongoose'
import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectDB } from '@/lib/mongodb'
import { TournamentModel } from '@/models/Tournament'
import { MatchModel } from '@/models/Match'
import { requireRole } from '@/lib/auth-helpers'
import { serializeMatch } from '@/lib/serializers'
import { calculateSurvivalTeam } from '@/lib/scoring'
import { FREE_FIRE_MAPS } from '@/lib/constants'
import type { FreeFireMap, MatchStatus, RosterTeam } from '@/lib/types'

const VALID_MAPS = new Set<string>(FREE_FIRE_MAPS.map((m) => m.name))

export async function POST(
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
            matchNumber?: number
            map?: FreeFireMap
            status?: MatchStatus
            playerCount?: number
            teams?: RosterTeam[]
            bestOf?: number
            teamA?: string
            teamB?: string
            membersA?: Array<{ name: string; kills?: number } | string>
            membersB?: Array<{ name: string; kills?: number } | string>
        }

        const map = body.map || 'Đảo Quân Sự'
        if (!VALID_MAPS.has(map)) {
            return NextResponse.json({ error: 'Map không hợp lệ.' }, { status: 400 })
        }

        const currentCount = await MatchModel.countDocuments({ tournamentId: id })
        const matchNumber =
            body.matchNumber && body.matchNumber > 0
                ? Math.trunc(body.matchNumber)
                : currentCount + 1

        const status: MatchStatus = body.status || 'upcoming'

        if (tournament.status === 'upcoming' && status !== 'upcoming') {
            return NextResponse.json(
                {
                    error:
                        'Giải đấu đang ở trạng thái "Sắp diễn ra", trạng thái trận đấu không thể là "Đang diễn ra" hoặc "Đã diễn ra".',
                },
                { status: 400 }
            )
        }

        if (tournament.mode === 'survival') {
            const rawTeams = Array.isArray(body.teams) && body.teams.length > 0
                ? body.teams
                : tournament.roster

            const formattedTeams = rawTeams
                .filter((t) => t.teamName?.trim())
                .map((t) =>
                    calculateSurvivalTeam({
                        teamName: t.teamName,
                        placement: 0,
                        members: (t.members || []).map((name) => ({ name, kills: 0 })),
                    })
                )

            // Đồng bộ danh sách team mới vào roster giải đấu nếu giải chưa có roster
            if (tournament.roster.length === 0 && formattedTeams.length > 0) {
                tournament.roster = formattedTeams.map((t) => ({
                    teamName: t.teamName,
                    members: t.members.map((m) => m.name),
                }))
                await tournament.save()
            }

            const created = await MatchModel.create({
                tournamentId: id,
                matchNumber,
                mode: 'survival',
                map,
                status,
                playerCount: Math.max(1, Math.trunc(Number(body.playerCount) || 48)),
                teams: formattedTeams,
            })

            revalidatePath('/')
            revalidatePath('/tournaments')
            revalidatePath(`/tournaments/${id}`)
            return NextResponse.json({ match: serializeMatch(created.toObject()) }, { status: 201 })
        }

        // Clash Squad / Liên Quân
        const teamA = body.teamA?.trim()
        const teamB = body.teamB?.trim()
        if (!teamA || !teamB) {
            return NextResponse.json(
                { error: 'Vui lòng nhập đầy đủ tên Đội A và Đội B.' },
                { status: 400 }
            )
        }

        const normalizeClashMembers = (
            raw: Array<{ name: string; kills?: number } | string> | undefined,
            fallbackTeamName: string
        ) => {
            const parsed = (raw || [])
                .map((m) =>
                    typeof m === 'string'
                        ? { name: m.trim(), kills: 0 }
                        : { name: m.name.trim(), kills: Math.max(0, Math.trunc(Number(m.kills) || 0)) }
                )
                .filter((m) => m.name)
            if (parsed.length > 0) return parsed
            const rosterMatch = tournament.roster.find(
                (t) => t.teamName.toLowerCase() === fallbackTeamName.toLowerCase()
            )
            return (rosterMatch?.members || [])
                .map((name) => ({ name: name.trim(), kills: 0 }))
                .filter((m) => m.name)
        }

        const membersA = normalizeClashMembers(body.membersA, teamA)
        const membersB = normalizeClashMembers(body.membersB, teamB)

        // Tự động bổ sung team + thành viên vào roster giải đấu nếu chưa có
        let rosterUpdated = false
        for (const [name, members] of [
            [teamA, membersA],
            [teamB, membersB],
        ] as const) {
            if (
                members.length > 0 &&
                !tournament.roster.some((r) => r.teamName.toLowerCase() === name.toLowerCase())
            ) {
                tournament.roster.push({
                    teamName: name,
                    members: members.map((m) => m.name),
                })
                rosterUpdated = true
            }
        }
        if (rosterUpdated) {
            await tournament.save()
        }

        const created = await MatchModel.create({
            tournamentId: id,
            matchNumber,
            mode: 'clash_squad',
            map,
            status,
            bestOf: Math.max(1, Math.trunc(Number(body.bestOf) || 3)),
            teamA,
            teamB,
            scoreA: 0,
            scoreB: 0,
            membersA,
            membersB,
        })

        revalidatePath('/')
        revalidatePath('/tournaments')
        revalidatePath(`/tournaments/${id}`)
        return NextResponse.json({ match: serializeMatch(created.toObject()) }, { status: 201 })
    } catch (error) {
        console.error('[POST /api/tournaments/[id]/matches]', error)
        return NextResponse.json(
            { error: 'Lỗi khi tạo trận đấu.' },
            { status: 500 }
        )
    }
}
