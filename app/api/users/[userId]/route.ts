import mongoose from 'mongoose'
import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import { UserModel } from '@/models/User'
import { requireRole } from '@/lib/auth-helpers'
import { serializeUser } from '@/lib/serializers'
import type { UserRole } from '@/lib/types'

const VALID_ROLES = new Set<UserRole>(['user', 'member', 'admin'])

export async function PATCH(
    req: Request,
    context: { params: Promise<{ userId: string }> }
) {
    const authResult = await requireRole(['admin'])
    if ('error' in authResult) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const { userId } = await context.params
    if (!mongoose.isValidObjectId(userId)) {
        return NextResponse.json({ error: 'ID người dùng không hợp lệ.' }, { status: 400 })
    }

    try {
        const body = (await req.json()) as { role?: UserRole }
        if (!body.role || !VALID_ROLES.has(body.role)) {
            return NextResponse.json({ error: 'Role không hợp lệ.' }, { status: 400 })
        }

        await connectDB()
        const target = await UserModel.findById(userId)
        if (!target) {
            return NextResponse.json({ error: 'Không tìm thấy người dùng.' }, { status: 404 })
        }

        if (target._id.toString() === authResult.user.id && body.role !== 'admin') {
            return NextResponse.json(
                { error: 'Không thể tự hạ quyền Admin của chính mình.' },
                { status: 400 }
            )
        }

        target.role = body.role
        await target.save()

        return NextResponse.json({ user: serializeUser(target.toObject()) })
    } catch (error) {
        console.error('[PATCH /api/users/[userId]]', error)
        return NextResponse.json(
            { error: 'Lỗi khi cập nhật quyền người dùng.' },
            { status: 500 }
        )
    }
}

export async function DELETE(
    _req: Request,
    context: { params: Promise<{ userId: string }> }
) {
    const authResult = await requireRole(['admin'])
    if ('error' in authResult) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const { userId } = await context.params
    if (!mongoose.isValidObjectId(userId)) {
        return NextResponse.json({ error: 'ID người dùng không hợp lệ.' }, { status: 400 })
    }

    try {
        await connectDB()
        const target = await UserModel.findById(userId)
        if (!target) {
            return NextResponse.json({ error: 'Không tìm thấy thành viên.' }, { status: 404 })
        }

        if (target._id.toString() === authResult.user.id) {
            return NextResponse.json(
                { error: 'Không thể tự xóa tài khoản Admin của chính mình.' },
                { status: 400 }
            )
        }

        await UserModel.findByIdAndDelete(userId)
        return NextResponse.json({ deleted: true })
    } catch (error) {
        console.error('[DELETE /api/users/[userId]]', error)
        return NextResponse.json(
            { error: 'Lỗi khi xóa thành viên.' },
            { status: 500 }
        )
    }
}
