import Link from 'next/link'
import { getSessionUser } from '@/lib/auth-helpers'
import { connectDB, isDatabaseConfigured } from '@/lib/mongodb'
import { UserModel } from '@/models/User'
import { serializeUser } from '@/lib/serializers'
import { sortUsersAdminFirst } from '@/lib/user-utils'
import { getAllTournamentsData } from '@/lib/tournament-queries'
import ManageDashboardClient from '@/components/manage/ManageDashboardClient'
import EsportsBackdrop from '@/components/ui/EsportsBackdrop'

export const dynamic = 'force-dynamic'

export const metadata = {
    title: 'Quản lý trang',
}

export default async function ManagePage() {
    const user = await getSessionUser()
    const allowed = Boolean(user && (user.role === 'admin' || user.role === 'member'))

    if (!user || !allowed) {
        return (
            <div
                className="relative overflow-hidden min-h-screen pt-32 pb-20 px-4 text-center"
                style={{ backgroundColor: 'var(--bg-primary)' }}
            >
                <EsportsBackdrop variant="command" />
                <div
                    className="relative z-10 max-w-md mx-auto p-8 rounded-xl"
                    style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border)' }}
                >
                    <h1 className="font-display font-bold text-2xl mb-2" style={{ color: 'var(--text-primary)' }}>
                        Không có quyền truy cập
                    </h1>
                    <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                        Trang quản lý chỉ dành cho tài khoản có quyền <strong>Admin</strong> hoặc <strong>Member</strong>.
                    </p>
                    <Link href="/" className="btn-primary py-2.5 px-5 text-sm">
                        ← Về trang chủ
                    </Link>
                </div>
            </div>
        )
    }

    const { tournaments } = await getAllTournamentsData()
    let users = [] as ReturnType<typeof serializeUser>[]

    if (isDatabaseConfigured()) {
        try {
            await connectDB()
            const rawUsers = await UserModel.find().sort({ createdAt: -1 }).lean()
            users = sortUsersAdminFirst(rawUsers.map(serializeUser))
        } catch (error) {
            console.error('[ManagePage users]', error)
        }
    }

    return (
        <ManageDashboardClient
            currentUserId={user.id}
            currentUserRole={user.role}
            initialTournaments={tournaments}
            initialUsers={users}
        />
    )
}
