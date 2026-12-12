import { NextResponse } from 'next/server'
import { connectDB, isDatabaseConfigured } from '@/lib/mongodb'
import { UserModel } from '@/models/User'
import { requireRole } from '@/lib/auth-helpers'
import { serializeUser } from '@/lib/serializers'
import { sortUsersAdminFirst } from '@/lib/user-utils'

export const dynamic = 'force-dynamic'

export async function GET() {
    const authResult = await requireRole(['admin', 'member'])
    if ('error' in authResult) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    if (!isDatabaseConfigured()) {
        return NextResponse.json({ users: [], dbConfigured: false })
    }

    try {
        await connectDB()
        const users = await UserModel.find().sort({ createdAt: -1 }).lean()
        return NextResponse.json({
            users: sortUsersAdminFirst(users.map(serializeUser)),
            dbConfigured: true,
        })
    } catch (error) {
        console.error('[GET /api/users]', error)
        return NextResponse.json(
            { error: 'Không thể tải danh sách người dùng.' },
            { status: 500 }
        )
    }
}
