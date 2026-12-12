import type { AppUser, UserRole } from './types'

const ROLE_SORT_ORDER: Record<UserRole, number> = {
    admin: 0,
    member: 1,
    user: 2,
}

/** Sắp xếp tài khoản với Admin luôn đứng đầu, tiếp theo là Member rồi User. */
export function sortUsersAdminFirst(users: AppUser[]): AppUser[] {
    return [...users].sort((a, b) => {
        const roleDiff = (ROLE_SORT_ORDER[a.role] ?? 9) - (ROLE_SORT_ORDER[b.role] ?? 9)
        if (roleDiff !== 0) return roleDiff
        const timeDiff =
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        if (timeDiff !== 0) return timeDiff
        return a.name.localeCompare(b.name, 'vi')
    })
}
