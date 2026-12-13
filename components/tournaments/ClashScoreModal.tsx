'use client'

import { useState } from 'react'
import CustomSelect, { type SelectOption } from '@/components/ui/CustomSelect'
import { useToast } from '@/components/ui/ToastProvider'
import { getClashTeamDisplayName, getMatchDisplayName } from '@/lib/match-utils'
import type { MatchDTO, MatchStatus, RosterTeam, SurvivalMemberScore } from '@/lib/types'

const SCORE_STATUS_OPTIONS: Array<SelectOption<MatchStatus>> = [
    { value: 'ongoing', label: 'Đang diễn ra', dotColor: '#22C55E' },
    { value: 'completed', label: 'Đã diễn ra', dotColor: '#71717A' },
]

export interface ClashScoreSavePayload {
    scoreA: number
    scoreB: number
    status: MatchStatus
    membersA: SurvivalMemberScore[]
    membersB: SurvivalMemberScore[]
}

interface ClashScoreModalProps {
    open: boolean
    match: MatchDTO
    roster?: RosterTeam[]
    customTitle?: string
    customSubtitle?: string
    initialScoreA?: number
    initialScoreB?: number
    initialStatus?: MatchStatus
    initialMembersA?: SurvivalMemberScore[]
    initialMembersB?: SurvivalMemberScore[]
    onSaveCustom?: (payload: ClashScoreSavePayload) => Promise<void>
    onClose: () => void
    onUpdated: () => void
}

function resolveInitialMembers(
    existing: SurvivalMemberScore[] | undefined,
    teamName: string | undefined,
    roster: RosterTeam[]
): SurvivalMemberScore[] {
    if (existing && existing.length > 0) {
        return existing.map((m) => ({ name: m.name, kills: Math.max(0, m.kills ?? 0) }))
    }
    const cleanName = teamName?.trim().toLowerCase()
    if (cleanName) {
        const matched = roster.find((r) => r.teamName.toLowerCase() === cleanName)
        if (matched?.members?.length) {
            return matched.members.map((name) => ({ name, kills: 0 }))
        }
    }
    return []
}

export default function ClashScoreModal({
    open,
    match,
    roster = [],
    customTitle,
    customSubtitle,
    initialScoreA,
    initialScoreB,
    initialStatus,
    initialMembersA,
    initialMembersB,
    onSaveCustom,
    onClose,
    onUpdated,
}: ClashScoreModalProps) {
    const toast = useToast()
    const teamAName = getClashTeamDisplayName(match.teamA)
    const teamBName = getClashTeamDisplayName(match.teamB)
    const [scoreA, setScoreA] = useState<number>(Math.max(0, initialScoreA ?? match.scoreA ?? 0))
    const [scoreB, setScoreB] = useState<number>(Math.max(0, initialScoreB ?? match.scoreB ?? 0))
    const [membersA, setMembersA] = useState<SurvivalMemberScore[]>(() =>
        resolveInitialMembers(initialMembersA ?? match.membersA, match.teamA, roster)
    )
    const [membersB, setMembersB] = useState<SurvivalMemberScore[]>(() =>
        resolveInitialMembers(initialMembersB ?? match.membersB, match.teamB, roster)
    )
    const [newMemberA, setNewMemberA] = useState('')
    const [newMemberB, setNewMemberB] = useState('')
    const resolvedStatus = initialStatus ?? match.status
    const [status, setStatus] = useState<MatchStatus>(
        resolvedStatus === 'upcoming' ? 'ongoing' : resolvedStatus
    )
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    if (!open) return null

    const parseDraftPlayers = (text: string): SurvivalMemberScore[] =>
        text
            .split(/[,;\n]+/)
            .map((s) => s.trim())
            .filter(Boolean)
            .map((name) => ({ name, kills: 0 }))

    const commitPendingDraftPlayers = () => {
        const pendingA = parseDraftPlayers(newMemberA)
        const pendingB = parseDraftPlayers(newMemberB)
        const nextMembersA = pendingA.length > 0 ? [...membersA, ...pendingA] : membersA
        const nextMembersB = pendingB.length > 0 ? [...membersB, ...pendingB] : membersB
        if (pendingA.length > 0) {
            setMembersA(nextMembersA)
            setNewMemberA('')
        }
        if (pendingB.length > 0) {
            setMembersB(nextMembersB)
            setNewMemberB('')
        }
        return { nextMembersA, nextMembersB }
    }

    const handleFinalUpdate = async () => {
        setSaving(true)
        setError('')
        const { nextMembersA, nextMembersB } = commitPendingDraftPlayers()
        try {
            if (onSaveCustom) {
                await onSaveCustom({
                    scoreA: Math.max(0, scoreA),
                    scoreB: Math.max(0, scoreB),
                    status,
                    membersA: nextMembersA,
                    membersB: nextMembersB,
                })
                setConfirmOpen(false)
                onUpdated()
                return
            }

            const res = await fetch(`/api/matches/${match._id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    scoreA: Math.max(0, scoreA),
                    scoreB: Math.max(0, scoreB),
                    status,
                    membersA: nextMembersA,
                    membersB: nextMembersB,
                }),
            })
            const data = (await res.json()) as { error?: string }
            if (!res.ok) {
                const msg = data.error || 'Không thể cập nhật tỷ số.'
                setError(msg)
                toast.error('Cập nhật tỷ số thất bại', msg)
                setConfirmOpen(false)
                setSaving(false)
                return
            }
            setConfirmOpen(false)
            toast.success(
                'Đã cập nhật tỷ số',
                `${teamAName} ${scoreA} — ${scoreB} ${teamBName}`
            )
            onUpdated()
        } catch (err) {
            const msg = err instanceof Error && err.message ? err.message : 'Lỗi kết nối máy chủ.'
            setError(msg)
            toast.error('Cập nhật tỷ số thất bại', msg)
            setConfirmOpen(false)
        } finally {
            setSaving(false)
        }
    }

    return (
        <>
            {/* ── Modal cập nhật Tử chiến (Ảnh 7) ── */}
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 backdrop-blur-sm" style={{ background: 'var(--modal-overlay)' }}>
                <div
                    className="w-full max-w-2xl rounded-xl p-6 shadow-2xl max-h-[92vh] overflow-y-auto"
                    style={{
                        background: 'var(--modal-surface)',
                        border: '1px solid var(--card-border)',
                        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55), 0 0 30px var(--red-glow)',
                    }}
                >
                    <div className="flex items-center justify-between gap-3 mb-6 pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
                        <div>
                            <h2 className="font-display font-bold text-2xl uppercase" style={{ color: 'var(--text-primary)' }}>
                                {customTitle || 'Cập nhật trận đấu'}
                            </h2>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                {customSubtitle || `${getMatchDisplayName(match)} • BO${match.bestOf || 3} • ${match.map}`}
                            </p>
                        </div>

                        <div className="w-40">
                            <CustomSelect
                                value={status}
                                options={SCORE_STATUS_OPTIONS}
                                onChange={setStatus}
                                compact
                                ariaLabel="Trạng thái trận đấu"
                            />
                        </div>
                    </div>

                    {error && (
                        <div
                            className="mb-4 px-4 py-2.5 rounded-lg text-sm"
                            style={{ backgroundColor: 'var(--red-glow)', border: '1px solid var(--red)', color: 'var(--red)' }}
                        >
                            {error}
                        </div>
                    )}

                    {/* Bảng + / - tỷ số (Ảnh 7) */}
                    <div className="py-6">
                        <div className="flex items-center justify-center gap-3 sm:gap-5 mb-6">
                            {/* Controls Đội A */}
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setScoreA((v) => v + 1)}
                                    aria-label="Tăng điểm Đội A"
                                    className="w-11 h-11 rounded-lg font-display font-bold text-2xl text-white flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                                    style={{ backgroundColor: '#16A34A' }}
                                >
                                    +
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setScoreA((v) => Math.max(0, v - 1))}
                                    aria-label="Giảm điểm Đội A"
                                    className="w-11 h-11 rounded-lg font-display font-bold text-2xl flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                                    style={{
                                        backgroundColor: 'var(--bg-secondary)',
                                        border: '1px solid var(--border-hover)',
                                        color: 'var(--red)',
                                    }}
                                >
                                    -
                                </button>
                            </div>

                            {/* Score display */}
                            <div className="flex items-center gap-3 px-2">
                                <span
                                    className="font-display font-bold text-5xl sm:text-6xl tabular-nums"
                                    style={{ color: 'var(--text-primary)' }}
                                >
                                    {scoreA}
                                </span>
                                <span className="font-display font-bold text-3xl" style={{ color: 'var(--red)' }}>
                                    —
                                </span>
                                <span
                                    className="font-display font-bold text-5xl sm:text-6xl tabular-nums"
                                    style={{ color: 'var(--text-primary)' }}
                                >
                                    {scoreB}
                                </span>
                            </div>

                            {/* Controls Đội B */}
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setScoreB((v) => v + 1)}
                                    aria-label="Tăng điểm Đội B"
                                    className="w-11 h-11 rounded-lg font-display font-bold text-2xl text-white flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                                    style={{ backgroundColor: '#16A34A' }}
                                >
                                    +
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setScoreB((v) => Math.max(0, v - 1))}
                                    aria-label="Giảm điểm Đội B"
                                    className="w-11 h-11 rounded-lg font-display font-bold text-2xl flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                                    style={{
                                        backgroundColor: 'var(--bg-secondary)',
                                        border: '1px solid var(--border-hover)',
                                        color: 'var(--red)',
                                    }}
                                >
                                    -
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center font-display font-bold text-lg sm:text-xl">
                            <span className="text-right truncate" style={{ color: 'var(--text-primary)' }}>
                                {teamAName}
                            </span>
                            <span className="text-sm uppercase" style={{ color: 'var(--red)' }}>
                                vs
                            </span>
                            <span className="text-left truncate" style={{ color: 'var(--text-primary)' }}>
                                {teamBName}
                            </span>
                        </div>
                    </div>

                    {/* ── Bảng nhập số Kill tuyển thủ giống chế độ Sinh tồn ── */}
                    <div className="mb-5 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div className="text-xs font-display font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                                Nhập số Kill tuyển thủ (Đồng bộ BXH MVP)
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {[
                                {
                                    side: 'A',
                                    label: teamAName,
                                    list: membersA,
                                    setter: setMembersA,
                                    draftName: newMemberA,
                                    setDraftName: setNewMemberA,
                                },
                                {
                                    side: 'B',
                                    label: teamBName,
                                    list: membersB,
                                    setter: setMembersB,
                                    draftName: newMemberB,
                                    setDraftName: setNewMemberB,
                                },
                            ].map((group) => {
                                const totalKills = group.list.reduce(
                                    (sum, m) => sum + Math.max(0, m.kills || 0),
                                    0
                                )
                                const addPlayer = () => {
                                    const parsed = parseDraftPlayers(group.draftName)
                                    if (parsed.length === 0) return
                                    group.setter((prev) => [...prev, ...parsed])
                                    group.setDraftName('')
                                }

                                return (
                                    <div
                                        key={group.side}
                                        className="rounded-xl overflow-hidden flex flex-col"
                                        style={{
                                            background: 'var(--card-sub-surface)',
                                            border: '1px solid var(--card-border)',
                                        }}
                                    >
                                        <div
                                            className="px-3.5 py-2.5 flex items-center justify-between"
                                            style={{ borderBottom: '1px solid var(--border)' }}
                                        >
                                            <span className="font-display font-bold text-sm uppercase truncate" style={{ color: 'var(--text-primary)' }}>
                                                {group.label}
                                            </span>
                                            <span
                                                className="text-[11px] font-display font-bold px-2 py-0.5 rounded"
                                                style={{ backgroundColor: 'var(--red-glow)', color: 'var(--red)' }}
                                            >
                                                {totalKills} kill
                                            </span>
                                        </div>

                                        <table className="w-full text-xs">
                                            <thead>
                                                <tr style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
                                                    <th className="py-2 px-2.5 text-left w-10">STT</th>
                                                    <th className="py-2 px-2 text-left">Thành viên</th>
                                                    <th className="py-2 px-2.5 text-right w-28">Kill</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {group.list.length === 0 ? (
                                                    <tr>
                                                        <td colSpan={3} className="py-4 px-3 text-center" style={{ color: 'var(--text-muted)' }}>
                                                            Chưa có tuyển thủ. Nhập bên dưới để thêm.
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    group.list.map((m, idx) => (
                                                        <tr key={`${m.name}-${idx}`} style={{ borderTop: '1px solid var(--border)' }}>
                                                            <td className="py-2 px-2.5 font-medium" style={{ color: 'var(--text-muted)' }}>
                                                                {idx + 1}
                                                            </td>
                                                            <td className="py-2 px-2 font-medium" style={{ color: 'var(--text-primary)' }}>
                                                                <div className="flex items-center justify-between gap-1">
                                                                    <span className="truncate max-w-[110px]">{m.name}</span>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            group.setter((prev) => prev.filter((_, i) => i !== idx))
                                                                        }
                                                                        aria-label={`Xóa ${m.name}`}
                                                                        className="text-[11px] px-1 rounded opacity-60 hover:opacity-100 cursor-pointer shrink-0"
                                                                        style={{ color: 'var(--red)' }}
                                                                    >
                                                                        ✕
                                                                    </button>
                                                                </div>
                                                            </td>
                                                            <td className="py-1.5 px-2.5 text-right">
                                                                <div className="inline-flex items-center gap-1">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            group.setter((prev) =>
                                                                                prev.map((item, i) =>
                                                                                    i === idx ? { ...item, kills: Math.max(0, item.kills - 1) } : item
                                                                                )
                                                                            )
                                                                        }
                                                                        className="w-6 h-6 rounded text-xs font-bold cursor-pointer"
                                                                        style={{
                                                                            backgroundColor: 'var(--bg-primary)',
                                                                            border: '1px solid var(--border-hover)',
                                                                            color: 'var(--text-secondary)',
                                                                        }}
                                                                    >
                                                                        -
                                                                    </button>
                                                                    <input
                                                                        type="number"
                                                                        min={0}
                                                                        value={m.kills}
                                                                        onFocus={(e) => e.target.select()}
                                                                        onChange={(e) => {
                                                                            const val = Math.max(0, Math.trunc(Number(e.target.value) || 0))
                                                                            group.setter((prev) =>
                                                                                prev.map((item, i) =>
                                                                                    i === idx ? { ...item, kills: val } : item
                                                                                )
                                                                            )
                                                                        }}
                                                                        className="w-11 px-1 py-1 rounded text-center font-bold outline-none"
                                                                        style={{
                                                                            backgroundColor: 'var(--bg-primary)',
                                                                            border: '1px solid var(--border-hover)',
                                                                            color: 'var(--text-primary)',
                                                                        }}
                                                                    />
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            group.setter((prev) =>
                                                                                prev.map((item, i) =>
                                                                                    i === idx ? { ...item, kills: item.kills + 1 } : item
                                                                                )
                                                                            )
                                                                        }
                                                                        className="w-6 h-6 rounded text-xs font-bold cursor-pointer"
                                                                        style={{
                                                                            backgroundColor: 'var(--red-glow)',
                                                                            border: '1px solid var(--red)',
                                                                            color: 'var(--red)',
                                                                        }}
                                                                    >
                                                                        +
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))
                                                )}
                                                <tr
                                                    style={{
                                                        borderTop: '2px solid var(--border-hover)',
                                                        backgroundColor: 'var(--bg-secondary)',
                                                    }}
                                                >
                                                    <td colSpan={2} className="py-2 px-2.5 font-display font-bold uppercase" style={{ color: 'var(--text-primary)' }}>
                                                        Tổng kill
                                                    </td>
                                                    <td className="py-2 px-2.5 text-right font-display font-bold text-sm" style={{ color: 'var(--red)' }}>
                                                        {totalKills}
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>

                                        {/* Thêm nhanh thành viên nếu thiếu */}
                                        <div
                                            className="p-2.5 flex items-center gap-1.5 mt-auto"
                                            style={{ borderTop: '1px solid var(--border)' }}
                                        >
                                            <input
                                                type="text"
                                                value={group.draftName}
                                                onChange={(e) => group.setDraftName(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault()
                                                        addPlayer()
                                                    }
                                                }}
                                                placeholder="Tên tuyển thủ (cách nhau dấu phẩy)"
                                                className="flex-1 min-w-0 px-2.5 py-1.5 rounded text-xs outline-none"
                                                style={{
                                                    backgroundColor: 'var(--bg-primary)',
                                                    border: '1px solid var(--border-hover)',
                                                    color: 'var(--text-primary)',
                                                }}
                                            />
                                            <button
                                                type="button"
                                                onClick={addPlayer}
                                                className="px-2.5 py-1.5 rounded text-[11px] font-display font-bold uppercase cursor-pointer shrink-0"
                                                style={{ backgroundColor: 'var(--red)', color: '#FFFFFF' }}
                                            >
                                                + Thêm
                                            </button>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2.5 rounded-lg font-display font-bold text-sm uppercase cursor-pointer"
                            style={{ backgroundColor: '#52525B', color: '#FFFFFF' }}
                        >
                            Hủy
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                commitPendingDraftPlayers()
                                setConfirmOpen(true)
                            }}
                            className="px-6 py-2.5 rounded-lg font-display font-bold text-sm uppercase text-white cursor-pointer"
                            style={{ backgroundColor: '#16A34A' }}
                        >
                            Cập nhật
                        </button>
                    </div>
                </div>
            </div>

            {/* ── Modal xác nhận cập nhật ── */}
            {confirmOpen && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 backdrop-blur-sm" style={{ background: 'var(--modal-overlay)' }}>
                    <div
                        className="w-full max-w-sm rounded-xl p-6 shadow-2xl text-center"
                        style={{
                            background: 'var(--modal-surface)',
                            border: '1px solid var(--card-border)',
                            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.6), 0 0 28px var(--red-glow)',
                        }}
                    >
                        <h3 className="font-display font-bold text-xl mb-2" style={{ color: 'var(--text-primary)' }}>
                            Xác nhận cập nhật tỷ số?
                        </h3>
                        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                            <strong>{teamAName}</strong> ({scoreA}) — ({scoreB}) <strong>{teamBName}</strong> sẽ được lưu và đồng bộ vào Bảng xếp hạng tổng.
                        </p>
                        <div className="flex items-center justify-center gap-3">
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => setConfirmOpen(false)}
                                className="px-5 py-2 rounded-lg font-display font-bold text-sm uppercase cursor-pointer"
                                style={{ backgroundColor: '#52525B', color: '#FFFFFF' }}
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => void handleFinalUpdate()}
                                className="px-6 py-2 rounded-lg font-display font-bold text-sm uppercase text-white cursor-pointer"
                                style={{ backgroundColor: '#16A34A' }}
                            >
                                {saving ? 'Đang lưu...' : 'Xác nhận'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}
