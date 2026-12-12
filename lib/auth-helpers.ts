import { auth } from '@/auth'
import type { UserRole } from '@/lib/types'

export async function getSessionUser() {
    const session = await auth()
    if (!session?.user?.email) return null
    return {
        id: session.user.id,
        name: session.user.name || session.user.email,
        email: session.user.email,
        image: session.user.image || '',
        role: (session.user.role || 'user') as UserRole,
    }
}

export async function requireRole(allowedRoles: UserRole[]) {
    const user = await getSessionUser()
    if (!user) {
        return { error: 'Bạn cần đăng nhập để thực hiện thao tác này.', status: 401 as const }
    }
    if (!allowedRoles.includes(user.role)) {
        return { error: 'Bạn không có quyền thực hiện thao tác này.', status: 403 as const }
    }
    return { user }
}

export function canManageMatches(role?: UserRole | null): boolean {
    return role === 'admin' || role === 'member'
}

export function canManageTournaments(role?: UserRole | null): boolean {
    return role === 'admin'
}
