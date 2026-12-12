'use client'

import { useCallback, useMemo, useState } from 'react'
import Link from 'next/link'
import { ROLE_LABELS } from '@/lib/constants'
import { sortUsersAdminFirst } from '@/lib/user-utils'
import { TournamentStatusBadge } from '@/components/tournaments/StatusBadge'
import TournamentFormModal from '@/components/tournaments/TournamentFormModal'
import CustomSelect, { type SelectOption } from '@/components/ui/CustomSelect'
import { useToast } from '@/components/ui/ToastProvider'
import EsportsBackdrop from '@/components/ui/EsportsBackdrop'
import BackButton from '@/components/ui/BackButton'
import { notifyRealtimeUpdate, useRealtimeSync } from '@/hooks/useRealtimeSync'
import type { AppUser, TournamentDTO, UserRole } from '@/lib/types'

const ROLE_OPTIONS: Array<SelectOption<UserRole>> = [
    { value: 'user', label: 'User', dotColor: '#71717A' },
    { value: 'member', label: 'Member', dotColor: '#F59E0B' },
    { value: 'admin', label: 'Admin', dotColor: '#EF4444' },
]

interface ManageDashboardClientProps {
    currentUserId: string
    currentUserRole: UserRole
    initialTournaments: TournamentDTO[]
    initialUsers: AppUser[]
}

export default function ManageDashboardClient({
    currentUserId,
    currentUserRole,
    initialTournaments,
    initialUsers,
}: ManageDashboardClientProps) {
    const isAdmin = currentUserRole === 'admin'
    const toast = useToast()
    const [tab, setTab] = useState<'tournaments' | 'users'>('tournaments')
    const [tournaments, setTournaments] = useState<TournamentDTO[]>(initialTournaments)
    const [users, setUsers] = useState<AppUser[]>(() => sortUsersAdminFirst(initialUsers))
    const [searchQuery, setSearchQuery] = useState('')
    const [createOpen, setCreateOpen] = useState(false)
    const [updatingUserId, setUpdatingUserId] = useState<string | null>(null)
    const [deletingUser, setDeletingUser] = useState<AppUser | null>(null)
    const [deletingUserBusy, setDeletingUserBusy] = useState(false)
    const [deletingTournament, setDeletingTournament] = useState<TournamentDTO | null>(null)
    const [message, setMessage] = useState('')

    const refreshData = useCallback(async () => {
        try {
            const [tRes, uRes] = await Promise.all([
                fetch('/api/tournaments', { cache: 'no-store' }),
                fetch('/api/users', { cache: 'no-store' }),
            ])
            if (tRes.ok) {
                const tData = (await tRes.json()) as { tournaments?: TournamentDTO[] }
                if (Array.isArray(tData.tournaments)) setTournaments(tData.tournaments)
            }
            if (uRes.ok) {
                const uData = (await uRes.json()) as { users?: AppUser[] }
                if (Array.isArray(uData.users)) setUsers(sortUsersAdminFirst(uData.users))
            }
        } catch {
            // Bỏ qua lỗi polling tạm thời
        }
    }, [])

    useRealtimeSync(refreshData, 'tournaments', 12000)

    const filteredTournaments = useMemo(() => {
        const q = searchQuery.trim().toLowerCase()
        if (!q) return tournaments
        return tournaments.filter(
            (t) =>
                t.title.toLowerCase().includes(q) ||
                t.game.toLowerCase().includes(q) ||
                t.format.toLowerCase().includes(q)
        )
    }, [tournaments, searchQuery])

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase()
        const sorted = sortUsersAdminFirst(users)
        if (!q) return sorted
        return sorted.filter(
            (u) =>
                u.name.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                ROLE_LABELS[u.role].label.toLowerCase().includes(q)
        )
    }, [users, searchQuery])

    const handleRoleChange = async (userId: string, nextRole: UserRole) => {
        setUpdatingUserId(userId)
        setMessage('')
        try {
            const res = await fetch(`/api/users/${userId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role: nextRole }),
            })
            const data = (await res.json()) as { user?: AppUser; error?: string }
            if (!res.ok || !data.user) {
                const msg = data.error || 'Không thể cập nhật quyền.'
                setMessage(msg)
                toast.error('Cập nhật quyền thất bại', msg)
                return
            }
            setUsers((prev) =>
                sortUsersAdminFirst(prev.map((u) => (u._id === userId ? data.user! : u)))
            )
            const okMsg = `Đã cập nhật quyền của ${data.user.name} thành ${ROLE_LABELS[nextRole].label}.`
            setMessage(okMsg)
            toast.success('Đã đổi phân quyền', okMsg)
        } finally {
            setUpdatingUserId(null)
        }
    }

    const handleDeleteUser = async () => {
        if (!deletingUser) return
        setDeletingUserBusy(true)
        setMessage('')
        try {
            const res = await fetch(`/api/users/${deletingUser._id}`, {
                method: 'DELETE',
            })
            const data = (await res.json()) as { error?: string }
            if (!res.ok) {
                const msg = data.error || 'Không thể xóa thành viên.'
                setMessage(msg)
                toast.error('Xóa thành viên thất bại', msg)
                return
            }
            setUsers((prev) => prev.filter((u) => u._id !== deletingUser._id))
            toast.success('Đã xóa thành viên', `${deletingUser.name} (${deletingUser.email})`)
            setDeletingUser(null)
        } catch {
            toast.error('Lỗi kết nối máy chủ')
        } finally {
            setDeletingUserBusy(false)
        }
    }

    const handleDeleteTournament = async () => {
        if (!deletingTournament) return
        const res = await fetch(`/api/tournaments/${deletingTournament._id}`, {
            method: 'DELETE',
        })
        if (res.ok) {
            toast.success('Đã xóa giải đấu', deletingTournament.title)
            setDeletingTournament(null)
            notifyRealtimeUpdate('tournaments')
            void refreshData()
        } else {
            toast.error('Xóa giải đấu thất bại')
        }
    }

    return (
        <div className="relative overflow-hidden pt-28 pb-20 min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
            <EsportsBackdrop variant="command" />
            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                {/* Back button */}
                <div>
                    <BackButton fallbackHref="/" />
                </div>

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <span
                            className="inline-block px-2.5 py-0.5 rounded text-xs font-display font-bold uppercase tracking-wider mb-2"
                            style={{
                                backgroundColor: `${ROLE_LABELS[currentUserRole].color}22`,
                                color: ROLE_LABELS[currentUserRole].color,
                                border: `1px solid ${ROLE_LABELS[currentUserRole].color}55`,
                            }}
                        >
                            Quyền: {ROLE_LABELS[currentUserRole].label}
                        </span>
                        <h1 className="font-display font-bold text-3xl sm:text-5xl uppercase" style={{ color: 'var(--text-primary)' }}>
                            Quản lý <span style={{ color: 'var(--red)' }}>trang</span>
                        </h1>
                        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                            Điều hành giải đấu, trận đấu và phân quyền thành viên BTC.
                        </p>
                    </div>

                    {isAdmin && (
                        <button
                            type="button"
                            onClick={() => setCreateOpen(true)}
                            className="btn-primary py-2.5 px-5 text-sm"
                        >
                            + Tạo giải đấu
                        </button>
                    )}
                </div>

                {/* Tabs + Search */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setTab('tournaments')}
                            className="px-4 py-2.5 font-display font-bold text-sm uppercase tracking-wider cursor-pointer"
                            style={{
                                color: tab === 'tournaments' ? 'var(--red)' : 'var(--text-secondary)',
                                borderBottom: tab === 'tournaments' ? '2px solid var(--red)' : '2px solid transparent',
                            }}
                        >
                            Giải đấu ({tournaments.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setTab('users')}
                            className="px-4 py-2.5 font-display font-bold text-sm uppercase tracking-wider cursor-pointer"
                            style={{
                                color: tab === 'users' ? 'var(--red)' : 'var(--text-secondary)',
                                borderBottom: tab === 'users' ? '2px solid var(--red)' : '2px solid transparent',
                            }}
                        >
                            Tài khoản &amp; Phân quyền ({users.length})
                        </button>
                    </div>

                    <div className="relative w-full md:w-80">
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                            style={{ color: 'var(--text-muted)' }}
                            aria-hidden="true"
                        >
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={
                                tab === 'tournaments'
                                    ? 'Tìm giải đấu theo tên, game...'
                                    : 'Tìm thành viên theo tên, email, quyền...'
                            }
                            aria-label="Tìm kiếm"
                            className="w-full pl-9 pr-8 py-2 rounded-lg text-sm outline-none"
                            style={{
                                background: 'var(--card-sub-surface)',
                                border: '1px solid var(--card-border)',
                                color: 'var(--text-primary)',
                            }}
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                aria-label="Xóa từ khóa tìm kiếm"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs px-1 cursor-pointer hover:text-[var(--red)]"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                ✕
                            </button>
                        )}
                    </div>
                </div>

                {message && (
                    <div
                        className="px-4 py-3 rounded-lg text-sm"
                        style={{
                            backgroundColor: 'var(--red-glow)',
                            border: '1px solid var(--red)',
                            color: 'var(--text-primary)',
                        }}
                    >
                        {message}
                    </div>
                )}

                {tab === 'tournaments' ? (
                    <div
                        className="rounded-xl overflow-hidden backdrop-blur-md"
                        style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
                    >
                        {filteredTournaments.length === 0 ? (
                            <div className="py-14 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                                {searchQuery.trim()
                                    ? 'Không tìm thấy giải đấu nào khớp từ khóa.'
                                    : 'Chưa có giải đấu nào.'}
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr
                                            className="font-display text-xs uppercase tracking-wider"
                                            style={{ background: 'var(--card-sub-surface)', color: 'var(--text-secondary)' }}
                                        >
                                            <th className="py-3.5 px-4 text-left">Tên giải đấu</th>
                                            <th className="py-3.5 px-4 text-left">Game</th>
                                            <th className="py-3.5 px-4 text-left">Chế độ / Thể thức</th>
                                            <th className="py-3.5 px-4 text-center">Trạng thái</th>
                                            <th className="py-3.5 px-4 text-center">Số trận</th>
                                            <th className="py-3.5 px-4 text-right">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredTournaments.map((t) => (
                                            <tr key={t._id} style={{ borderTop: '1px solid var(--border)' }}>
                                                <td className="py-3.5 px-4 font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
                                                    <Link href={`/tournaments/${t._id}`} className="hover:text-[var(--red)]">
                                                        {t.title}
                                                    </Link>
                                                </td>
                                                <td className="py-3.5 px-4" style={{ color: 'var(--text-secondary)' }}>
                                                    {t.game}
                                                </td>
                                                <td className="py-3.5 px-4" style={{ color: 'var(--text-secondary)' }}>
                                                    {t.mode === 'survival' ? 'Sinh tồn' : 'Tử chiến'} • {t.format}
                                                </td>
                                                <td className="py-3.5 px-4 text-center">
                                                    <TournamentStatusBadge status={t.status} />
                                                </td>
                                                <td className="py-3.5 px-4 text-center" style={{ color: 'var(--text-primary)' }}>
                                                    {t.matchCount ?? 0}
                                                </td>
                                                <td className="py-3.5 px-4 text-right">
                                                    <div className="inline-flex items-center gap-2">
                                                        <Link
                                                            href={`/tournaments/${t._id}`}
                                                            className="px-3 py-1 rounded text-xs font-display font-bold uppercase"
                                                            style={{
                                                                backgroundColor: 'var(--red-glow)',
                                                                color: 'var(--red)',
                                                            }}
                                                        >
                                                            Quản lý trận
                                                        </Link>
                                                        {isAdmin && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setDeletingTournament(t)}
                                                                className="px-2.5 py-1 rounded text-xs font-display font-semibold uppercase cursor-pointer"
                                                                style={{
                                                                    border: '1px solid rgba(239,68,68,0.4)',
                                                                    color: 'var(--red)',
                                                                }}
                                                            >
                                                                Xóa
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                ) : (
                    <div
                        className="rounded-xl overflow-visible backdrop-blur-md"
                        style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
                    >
                        {filteredUsers.length === 0 ? (
                            <div className="py-14 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                                {searchQuery.trim()
                                    ? 'Không tìm thấy thành viên nào khớp từ khóa.'
                                    : 'Chưa có tài khoản nào đăng nhập vào hệ thống.'}
                            </div>
                        ) : (
                            <div className="overflow-x-auto md:overflow-visible">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr
                                            className="font-display text-xs uppercase tracking-wider"
                                            style={{ background: 'var(--card-sub-surface)', color: 'var(--text-secondary)' }}
                                        >
                                            <th className="py-3.5 px-4 text-left">Thành viên</th>
                                            <th className="py-3.5 px-4 text-left">Email</th>
                                            <th className="py-3.5 px-4 text-center">Quyền hiện tại</th>
                                            {isAdmin && <th className="py-3.5 px-4 text-right">Phân quyền &amp; Thao tác</th>}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredUsers.map((u) => (
                                            <tr key={u._id} style={{ borderTop: '1px solid var(--border)' }}>
                                                <td className="py-3 px-4 font-medium" style={{ color: 'var(--text-primary)' }}>
                                                    <span>{u.name}</span>
                                                    {u._id === currentUserId && (
                                                        <span
                                                            className="ml-2 text-[10px] font-display font-bold uppercase px-1.5 py-0.5 rounded"
                                                            style={{ backgroundColor: 'var(--red-glow)', color: 'var(--red)' }}
                                                        >
                                                            Bạn
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4" style={{ color: 'var(--text-secondary)' }}>
                                                    {u.email}
                                                </td>
                                                <td className="py-3 px-4 text-center">
                                                    <span
                                                        className="inline-block px-2.5 py-0.5 rounded text-xs font-display font-bold uppercase"
                                                        style={{
                                                            backgroundColor: `${ROLE_LABELS[u.role].color}22`,
                                                            color: ROLE_LABELS[u.role].color,
                                                        }}
                                                    >
                                                        {ROLE_LABELS[u.role].label}
                                                    </span>
                                                </td>
                                                {isAdmin && (
                                                    <td className="py-3 px-4 text-right">
                                                        <div className="inline-flex items-center justify-end gap-2">
                                                            <div className="w-32 text-left">
                                                                <CustomSelect
                                                                    value={u.role}
                                                                    options={ROLE_OPTIONS}
                                                                    disabled={updatingUserId === u._id || u._id === currentUserId}
                                                                    onChange={(nextRole) =>
                                                                        void handleRoleChange(u._id, nextRole)
                                                                    }
                                                                    compact
                                                                    ariaLabel={`Đổi phân quyền cho ${u.name}`}
                                                                />
                                                            </div>
                                                            <button
                                                                type="button"
                                                                disabled={u._id === currentUserId}
                                                                onClick={() => setDeletingUser(u)}
                                                                aria-label={`Xóa thành viên ${u.name}`}
                                                                className="px-2.5 py-1.5 rounded-lg text-xs font-display font-semibold uppercase cursor-pointer transition-colors disabled:opacity-35 disabled:cursor-not-allowed"
                                                                style={{
                                                                    border: '1px solid rgba(239,68,68,0.45)',
                                                                    color: 'var(--red)',
                                                                }}
                                                            >
                                                                Xóa
                                                            </button>
                                                        </div>
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {createOpen && (
                <TournamentFormModal
                    open={createOpen}
                    onClose={() => setCreateOpen(false)}
                    onSaved={() => {
                        setCreateOpen(false)
                        notifyRealtimeUpdate('tournaments')
                        void refreshData()
                    }}
                />
            )}

            {deletingTournament && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm" style={{ background: 'var(--modal-overlay)' }}>
                    <div
                        className="w-full max-w-sm rounded-xl p-6 shadow-2xl text-center"
                        style={{
                            background: 'var(--modal-surface)',
                            border: '1px solid var(--card-border)',
                            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55), 0 0 28px var(--red-glow)',
                        }}
                    >
                        <h3 className="font-display font-bold text-xl mb-2" style={{ color: 'var(--text-primary)' }}>
                            Xóa giải đấu?
                        </h3>
                        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                            Xóa <strong>{deletingTournament.title}</strong> và toàn bộ trận đấu bên trong?
                        </p>
                        <div className="flex justify-center gap-3">
                            <button
                                type="button"
                                onClick={() => setDeletingTournament(null)}
                                className="btn-outline py-2 px-5 text-sm"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleDeleteTournament()}
                                className="btn-primary py-2 px-5 text-sm"
                            >
                                Xóa
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {deletingUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm" style={{ background: 'var(--modal-overlay)' }}>
                    <div
                        className="w-full max-w-sm rounded-xl p-6 shadow-2xl text-center"
                        style={{
                            background: 'var(--modal-surface)',
                            border: '1px solid var(--card-border)',
                            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55), 0 0 28px var(--red-glow)',
                        }}
                    >
                        <h3 className="font-display font-bold text-xl mb-2" style={{ color: 'var(--text-primary)' }}>
                            Xóa thành viên?
                        </h3>
                        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                            Bạn có chắc muốn xóa tài khoản <strong>{deletingUser.name}</strong> ({deletingUser.email}) khỏi hệ thống?
                        </p>
                        <div className="flex justify-center gap-3">
                            <button
                                type="button"
                                disabled={deletingUserBusy}
                                onClick={() => setDeletingUser(null)}
                                className="btn-outline py-2 px-5 text-sm"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                disabled={deletingUserBusy}
                                onClick={() => void handleDeleteUser()}
                                className="btn-primary py-2 px-5 text-sm"
                            >
                                {deletingUserBusy ? 'Đang xóa...' : 'Xác nhận xóa'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
