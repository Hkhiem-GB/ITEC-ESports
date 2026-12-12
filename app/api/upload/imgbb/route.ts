import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/auth-helpers'

const MAX_IMAGE_BYTES = 10 * 1024 * 1024 // 10MB

export async function POST(req: Request) {
    const authResult = await requireRole(['admin', 'member'])
    if ('error' in authResult) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const apiKey = process.env.IMGBB_API_KEY?.trim()
    if (!apiKey) {
        return NextResponse.json(
            { error: 'IMGBB_API_KEY chưa được cấu hình trong .env.local (lấy key miễn phí tại api.imgbb.com).' },
            { status: 503 }
        )
    }

    try {
        const formData = await req.formData()
        const file = formData.get('image')
        if (!(file instanceof File)) {
            return NextResponse.json({ error: 'Vui lòng chọn file ảnh hợp lệ.' }, { status: 400 })
        }

        if (!file.type.startsWith('image/')) {
            return NextResponse.json({ error: 'Chỉ hỗ trợ định dạng file ảnh.' }, { status: 400 })
        }

        if (file.size > MAX_IMAGE_BYTES) {
            return NextResponse.json({ error: 'Kích thước ảnh tối đa là 10MB.' }, { status: 400 })
        }

        const buffer = Buffer.from(await file.arrayBuffer())
        const base64Image = buffer.toString('base64')

        const imgbbBody = new FormData()
        imgbbBody.append('image', base64Image)
        if (file.name) {
            imgbbBody.append('name', file.name.replace(/\.[^.]+$/, ''))
        }

        const res = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            body: imgbbBody,
        })

        const payload = (await res.json()) as {
            success?: boolean
            data?: { url?: string; display_url?: string; delete_url?: string }
            error?: { message?: string }
        }

        if (!res.ok || !payload.success || !payload.data) {
            return NextResponse.json(
                { error: payload.error?.message || 'Upload ảnh lên ImgBB thất bại.' },
                { status: 502 }
            )
        }

        return NextResponse.json({
            url: payload.data.display_url || payload.data.url,
            deleteUrl: payload.data.delete_url,
        })
    } catch (error) {
        console.error('[POST /api/upload/imgbb]', error)
        return NextResponse.json(
            { error: 'Lỗi máy chủ khi tải ảnh lên ImgBB.' },
            { status: 500 }
        )
    }
}
