'use client'

import { useState } from 'react'
import { calculateSurvivalTeam, getPlacementPoints } from '@/lib/scoring'
import { getMatchDisplayName } from '@/lib/match-utils'
import CustomSelect, { type SelectOption } from '@/components/ui/CustomSelect'
import { useToast } from '@/components/ui/ToastProvider'
import type { MatchDTO, MatchStatus, SurvivalTeamScore } from '@/lib/types'

const SCORE_STATUS_OPTIONS: Array<SelectOption<MatchStatus>> = [
    { value: 'ongoing', label: 'Đang diễn ra', dotColor: '#22C55E' },
    { value: 'completed', label: 'Đã diễn ra', dotColor: '#71717A' },
]

interface SurvivalScoreModalProps {
    open: boolean
    match: MatchDTO
    readOnly?: boolean
    onClose: () => void
    onUpdated: () => void
}

export default function SurvivalScoreModal({
    open,
    match,
    readOnly = false,
    onClose,
    onUpdated,
}: SurvivalScoreModalProps) {
    const toast = useToast()
    const [teams, setTeams] = useState<SurvivalTeamScore[]>(() =>
        (match.teams || []).map((t) => calculateSurvivalTeam(t))
    )
    const [matchStatus, setMatchStatus] = useState<MatchStatus>(
        match.status === 'upcoming' ? 'ongoing' : match.status
    )
    const [editingIndex, setEditingIndex] = useState<number | null>(null)
    const [draftPlacement, setDraftPlacement] = useState<number>(0)
    const [draftKills, setDraftKills] = useState<number[]>([])
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    if (!open) return null

    const openTeamEditor = (index: number) => {
        if (readOnly) return
        const target = teams[index]
        setEditingIndex(index)
        setDraftPlacement(target.placement || 0)
        setDraftKills(target.members.map((m) => m.kills || 0))
    }

    const saveTeamDraft = () => {
        if (editingIndex === null) return
        setTeams((prev) =>
            prev.map((team, idx) => {
                if (idx !== editingIndex) return team
                return calculateSurvivalTeam({
                    teamName: team.teamName,
                    placement: draftPlacement,
                    members: team.members.map((m, mIdx) => ({
                        name: m.name,
                        kills: Math.max(0, Math.trunc(draftKills[mIdx] ?? 0)),
                    })),
                })
            })
        )
        setEditingIndex(null)
    }

    const handleFinalUpdate = async () => {
        setSaving(true)
        setError('')
        try {
            const res = await fetch(`/api/matches/${match._id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    status: matchStatus,
                    teams,
                }),
            })
            const data = (await res.json()) as { error?: string }
            if (!res.ok) {
                const msg = data.error || 'Không thể cập nhật trận đấu.'
                setError(msg)
                toast.error('Cập nhật điểm thất bại', msg)
                setConfirmOpen(false)
                setSaving(false)
                return
            }
            setConfirmOpen(false)
            toast.success('Đã cập nhật điểm trận đấu', `${getMatchDisplayName(match)} đã đồng bộ vào BXH tổng.`)
            onUpdated()
        } catch {
            setError('Lỗi kết nối máy chủ.')
            toast.error('Lỗi hệ thống', 'Không thể kết nối máy chủ.')
            setConfirmOpen(false)
        } finally {
            setSaving(false)
        }
    }

    const editingTeam = editingIndex !== null ? teams[editingIndex] : null
    const takenPlacements = new Set(
        teams
            .filter((_, idx) => idx !== editingIndex)
            .map((t) => Math.trunc(Number(t.placement) || 0))
            .filter((p) => p >= 1 && p <= 12)
    )
    const availableTopOptions: Array<SelectOption<string>> = [
        { value: '0', label: 'Chưa xếp hạng (0đ)', dotColor: '#71717A' },
        ...Array.from({ length: 12 }, (_, i) => i + 1)
            .filter((top) => !takenPlacements.has(top))
            .map((top) => ({
                value: String(top),
                label: `Top ${top} (+${getPlacementPoints(top)}đ)`,
                dotColor: top === 1 ? '#FBBF24' : top <= 3 ? '#EF4444' : '#22C55E',
            })),
    ]
    const draftTotalKills = draftKills.reduce((sum, k) => sum + Math.max(0, k || 0), 0)
    const draftPlacementPts = getPlacementPoints(draftPlacement)
    const draftTotalPoints = draftPlacementPts + draftTotalKills

    return (
        <>
            {/* ── Modal chính (Ảnh 6): Danh sách team ── */}
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm" style={{ background: 'var(--modal-overlay)' }}>
                <div
                    className="w-full max-w-4xl rounded-xl p-6 shadow-2xl my-8 max-h-[92vh] overflow-y-auto"
                    style={{
                        background: 'var(--modal-surface)',
                        border: '1px solid var(--card-border)',
                        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55), 0 0 30px var(--red-glow)',
                    }}
                >
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
                        <div>
                            <h2 className="font-display font-bold text-2xl uppercase" style={{ color: 'var(--text-primary)' }}>
                                {readOnly ? `Bảng điểm ${getMatchDisplayName(match)}` : `Cập nhật trận đấu — ${getMatchDisplayName(match)}`}
                            </h2>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                Map: {match.map} • {readOnly ? 'Chế độ Sinh tồn' : 'Nhấn vào từng team để nhập thứ hạng & số kill'}
                            </p>
                        </div>

                        {!readOnly && (
                            <div className="w-44">
                                <CustomSelect
                                    value={matchStatus}
                                    options={SCORE_STATUS_OPTIONS}
                                    onChange={setMatchStatus}
                                    compact
                                    ariaLabel="Trạng thái trận đấu"
                                />
                            </div>
                        )}
                    </div>

                    {error && (
                        <div
                            className="mb-4 px-4 py-2.5 rounded-lg text-sm"
                            style={{ backgroundColor: 'var(--red-glow)', border: '1px solid var(--red)', color: 'var(--red)' }}
                        >
                            {error}
                        </div>
                    )}

                    {teams.length === 0 ? (
                        <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                            Trận đấu chưa có danh sách team. Hãy chỉnh sửa trận để import danh sách từ Excel.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                            {teams.map((team, idx) => (
                                <button
                                    key={`${team.teamName}-${idx}`}
                                    type="button"
                                    disabled={readOnly}
                                    onClick={() => openTeamEditor(idx)}
                                    className={`p-4 rounded-xl text-left transition-all ${readOnly ? 'cursor-default' : 'cursor-pointer hover:border-[var(--red)]'}`}
                                    style={{
                                        background: 'var(--card-sub-surface)',
                                        border: '1px solid var(--card-border)',
                                    }}
                                >
                                    <div className="flex items-center justify-between gap-2 mb-2.5 pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
                                        <div className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
                                            {idx + 1}. {team.teamName}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {team.placement > 0 && (
                                                <span className="text-xs px-2 py-0.5 rounded font-semibold bg-amber-500/20 text-amber-400">
                                                    Top {team.placement}
                                                </span>
                                            )}
                                            <span
                                                className="font-display font-bold text-sm px-2.5 py-0.5 rounded"
                                                style={{ backgroundColor: 'var(--red-glow)', color: 'var(--red)' }}
                                            >
                                                {team.totalPoints} điểm
                                            </span>
                                        </div>
                                    </div>

                                    <div className="space-y-1 text-xs">
                                        {team.members.map((member, mIdx) => (
                                            <div key={`${member.name}-${mIdx}`} className="flex items-center justify-between" style={{ color: 'var(--text-secondary)' }}>
                                                <span>— {member.name}</span>
                                                <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                                                    {member.kills} kill
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Bottom buttons (Ảnh 6: Hủy | Cập nhật) */}
                    <div className="flex items-center justify-end gap-3 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2.5 rounded-lg font-display font-bold text-sm uppercase cursor-pointer"
                            style={{ backgroundColor: '#52525B', color: '#FFFFFF' }}
                        >
                            {readOnly ? 'Đóng' : 'Hủy'}
                        </button>
                        {!readOnly && (
                            <button
                                type="button"
                                onClick={() => setConfirmOpen(true)}
                                className="px-6 py-2.5 rounded-lg font-display font-bold text-sm uppercase text-white cursor-pointer"
                                style={{ backgroundColor: '#16A34A' }}
                            >
                                Cập nhật
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* ── Modal chi tiết team (Ảnh 8): Nhập thứ hạng & kill từng thành viên ── */}
            {editingTeam && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 backdrop-blur-sm" style={{ background: 'var(--modal-overlay)' }}>
                    <div
                        className="w-full max-w-md rounded-xl p-6 shadow-2xl"
                        style={{
                            background: 'var(--modal-surface)',
                            border: '2px solid var(--red)',
                            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.6), 0 0 28px var(--red-glow)',
                        }}
                    >
                        <h3 className="font-display font-bold text-2xl text-center mb-4 uppercase" style={{ color: 'var(--text-primary)' }}>
                            {editingTeam.teamName}
                        </h3>

                        {/* Thứ hạng (chỉ hiện các Top chưa có team nào chọn) */}
                        <div
                            className="flex items-center justify-between gap-3 p-3 rounded-lg mb-4"
                            style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-hover)' }}
                        >
                            <label className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
                                Thứ hạng (Top 1–12):
                            </label>
                            <div className="flex items-center gap-2">
                                <div className="w-44">
                                    <CustomSelect
                                        value={String(draftPlacement)}
                                        options={availableTopOptions}
                                        onChange={(val) => setDraftPlacement(Math.max(0, Math.min(12, Number(val) || 0)))}
                                        compact
                                        ariaLabel="Chọn thứ hạng Top"
                                    />
                                </div>
                                <span className="text-xs font-bold shrink-0" style={{ color: 'var(--red)' }}>
                                    +{draftPlacementPts}đ
                                </span>
                            </div>
                        </div>

                        {/* Bảng STT | Thành viên | Kill (Ảnh 8) */}
                        <div className="rounded-lg overflow-hidden mb-4" style={{ border: '1px solid var(--border-hover)' }}>
                            <table className="w-full text-sm">
                                <thead>
                                    <tr style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
                                        <th className="py-2 px-3 text-left w-12">STT</th>
                                        <th className="py-2 px-3 text-left">Thành viên</th>
                                        <th className="py-2 px-3 text-right w-24">Kill</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {editingTeam.members.map((member, mIdx) => (
                                        <tr
                                            key={`${member.name}-${mIdx}`}
                                            style={{ borderTop: '1px solid var(--border)' }}
                                        >
                                            <td className="py-2 px-3 font-medium" style={{ color: 'var(--text-muted)' }}>
                                                {mIdx + 1}
                                            </td>
                                            <td className="py-2 px-3 font-medium" style={{ color: 'var(--text-primary)' }}>
                                                {member.name}
                                            </td>
                                            <td className="py-1.5 px-3 text-right">
                                                <input
                                                    type="number"
                                                    min={0}
                                                    value={draftKills[mIdx] ?? 0}
                                                    onChange={(e) => {
                                                        const val = Math.max(0, Math.trunc(Number(e.target.value) || 0))
                                                        setDraftKills((prev) =>
                                                            prev.map((k, kIdx) => (kIdx === mIdx ? val : k))
                                                        )
                                                    }}
                                                    className="w-16 px-2 py-1 rounded text-center font-bold outline-none"
                                                    style={{
                                                        backgroundColor: 'var(--bg-primary)',
                                                        border: '1px solid var(--border-hover)',
                                                        color: 'var(--text-primary)',
                                                    }}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                    {/* Dòng Tổng kill bổ sung ở dưới dòng thành viên */}
                                    <tr
                                        style={{
                                            borderTop: '2px solid var(--border-hover)',
                                            backgroundColor: 'var(--bg-secondary)',
                                        }}
                                    >
                                        <td colSpan={2} className="py-2.5 px-3 font-display font-bold uppercase" style={{ color: 'var(--text-primary)' }}>
                                            Tổng kill
                                        </td>
                                        <td className="py-2.5 px-3 text-right font-display font-bold text-base" style={{ color: 'var(--red)' }}>
                                            {draftTotalKills}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div
                            className="flex items-center justify-between px-3 py-2 rounded-lg mb-5 text-xs"
                            style={{ backgroundColor: 'var(--red-glow)', color: 'var(--text-primary)' }}
                        >
                            <span>Điểm hạng ({draftPlacementPts}) + Kill ({draftTotalKills})</span>
                            <strong className="font-display text-base" style={{ color: 'var(--red)' }}>
                                Tổng: {draftTotalPoints} điểm
                            </strong>
                        </div>

                        <div className="flex items-center justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => setEditingIndex(null)}
                                className="px-4 py-2 rounded-lg font-display font-bold text-xs uppercase cursor-pointer"
                                style={{ backgroundColor: '#52525B', color: '#FFFFFF' }}
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                onClick={saveTeamDraft}
                                className="px-5 py-2 rounded-lg font-display font-bold text-xs uppercase text-white cursor-pointer"
                                style={{ backgroundColor: '#16A34A' }}
                            >
                                Xác nhận
                            </button>
                        </div>
                    </div>
                </div>
            )}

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
                            Xác nhận cập nhật?
                        </h3>
                        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                            Điểm số của tất cả đội trong <strong>Trận {match.matchNumber}</strong> sẽ được lưu và đồng bộ vào Bảng xếp hạng tổng.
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
