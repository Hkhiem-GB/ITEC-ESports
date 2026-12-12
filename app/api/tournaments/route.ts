import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectDB, isDatabaseConfigured } from '@/lib/mongodb'
import { TournamentModel } from '@/models/Tournament'
import { MatchModel } from '@/models/Match'
import { requireRole } from '@/lib/auth-helpers'
import { serializeTournament } from '@/lib/serializers'
import { GAME_OPTIONS } from '@/lib/constants'
import type { GameName, TournamentMode, TournamentStatus } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
    if (!isDatabaseConfigured()) {
        return NextResponse.json({
            tournaments: [],
            dbConfigured: false,
        })
    }

    try {
        await connectDB()
        const [tournaments, matchCounts] = await Promise.all([
            TournamentModel.find()
                .select('-roster -description')
                .sort({ createdAt: -1 })
                .lean(),
            MatchModel.aggregate<{ _id: string; count: number }>([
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

        return NextResponse.json({
            tournaments: serialized,
            dbConfigured: true,
        })
    } catch (error) {
        console.error('[GET /api/tournaments]', error)
        return NextResponse.json(
            { error: 'Không thể kết nối MongoDB để tải danh sách giải đấu.', dbConfigured: true },
            { status: 500 }
        )
    }
}

export async function POST(req: Request) {
    const authResult = await requireRole(['admin'])
    if ('error' in authResult) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    if (!isDatabaseConfigured()) {
        return NextResponse.json(
            { error: 'MONGODB_URI chưa được cấu hình trong .env.local' },
            { status: 503 }
        )
    }

    try {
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
        }

        const title = body.title?.trim()
        const format = body.format?.trim()
        const game = body.game || 'Garena Free Fire VN'
        const mode: TournamentMode =
            game === 'Liên Quân Mobile' ? 'clash_squad' : body.mode || 'survival'
        const status: TournamentStatus = body.status || 'upcoming'

        if (!title || !format) {
            return NextResponse.json(
                { error: 'Vui lòng nhập đầy đủ tên giải đấu và thể thức.' },
                { status: 400 }
            )
        }

        const gameMeta = GAME_OPTIONS.find((g) => g.value === game) ?? GAME_OPTIONS[0]

        const resolvedTheme = body.themeImage?.trim() || gameMeta.defaultTheme

        await connectDB()
        const created = await TournamentModel.create({
            title,
            game,
            format,
            mode,
            status,
            themeImage: resolvedTheme,
            bannerImage: body.bannerImage?.trim() || resolvedTheme,
            videoUrl: body.videoUrl?.trim() || '',
            description: body.description?.trim() || '',
            roster: [],
            createdBy: authResult.user.id || undefined,
        })

        revalidatePath('/')
        revalidatePath('/tournaments')
        revalidatePath('/manage')

        return NextResponse.json(
            { tournament: serializeTournament(created.toObject(), 0) },
            { status: 201 }
        )
    } catch (error) {
        console.error('[POST /api/tournaments]', error)
        return NextResponse.json(
            { error: 'Lỗi khi tạo giải đấu mới.' },
            { status: 500 }
        )
    }
}
