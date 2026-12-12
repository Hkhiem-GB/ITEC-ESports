'use client'

import { useState } from 'react'
import { downloadSampleRosterExcel, parseTeamsExcel } from '@/lib/excel'
import { useToast } from '@/components/ui/ToastProvider'
import type { RosterTeam, TournamentDTO } from '@/lib/types'

interface RosterModalProps {
    open: boolean
    tournament: TournamentDTO
    onClose: () => void
    onSaved: (updated: TournamentDTO) => void
}

interface RosterDraftItem {
    uid: string
    originalName: string
    teamName: string
    membersText: string
}

function parseMembers(text: string): string[] {
    return text
        .split(/[,;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean)
}

export default function RosterModal({
    open,
    tournament,
    onClose,
    onSaved,
}: RosterModalProps) {
    const toast = useToast()
    const [roster, setRoster] = useState<RosterDraftItem[]>(() =>
        tournament.roster.map((t, idx) => ({
            uid: `init-${idx}`,
            originalName: t.teamName,
            teamName: t.teamName,
            membersText: t.members.join(', '),
        }))
    )
    const [teamName, setTeamName] = useState('')
    const [membersInput, setMembersInput] = useState('')
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    if (!open) return null

    const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        try {
            const buffer = await file.arrayBuffer()
            const parsed = parseTeamsExcel(buffer)
            if (parsed.length === 0) {
                setError('File Excel không có dữ liệu hợp lệ.')
                toast.error('Import Excel thất bại', 'File không có dữ liệu hợp lệ.')
                return
            }
            setRoster(
                parsed.map((t, idx) => ({
                    uid: `excel-${Date.now()}-${idx}`,
                    originalName: '',
                    teamName: t.teamName,
                    membersText: t.members.join(', '),
                }))
            )
            setError('')
            toast.success('Import danh sách thành công', `Đã nạp ${parsed.length} đội.`)
        } catch {
            setError('Không thể đọc file Excel.')
            toast.error('Import Excel thất bại', 'Không thể đọc file Excel.')
        }
    }

    const handleAddTeam = () => {
        const clean = teamName.trim()
        if (!clean) return
        setRoster((prev) => [
            ...prev,
            {
                uid: `new-${Date.now()}-${prev.length}`,
                originalName: '',
                teamName: clean,
                membersText: parseMembers(membersInput).join(', '),
            },
        ])
        setTeamName('')
        setMembersInput('')
        setError('')
    }

    const handleSave = async () => {
        const normalized: RosterTeam[] = []
        const seen = new Set<string>()
        for (const item of roster) {
            const cleanName = item.teamName.trim()
            if (!cleanName) {
                setError('Tên đội không được để trống.')
                return
            }
            const key = cleanName.toLowerCase()
            if (seen.has(key)) {
                setError(`Tên đội "${cleanName}" đang bị trùng. Mỗi đội cần một tên riêng.`)
                return
            }
            seen.add(key)
            normalized.push({
                teamName: cleanName,
                members: parseMembers(item.membersText),
            })
        }

        // Chỉ đồng bộ đổi tên sang các trận đã tạo nếu tên gốc xuất hiện duy nhất 1 lần
        const originalCounts = new Map<string, number>()
        for (const item of roster) {
            const orig = item.originalName.trim().toLowerCase()
            if (orig) originalCounts.set(orig, (originalCounts.get(orig) ?? 0) + 1)
        }
        const teamRenames = roster
            .filter((item) => {
                const orig = item.originalName.trim()
                const next = item.teamName.trim()
                return (
                    orig &&
                    next &&
                    orig.toLowerCase() !== next.toLowerCase() &&
                    (originalCounts.get(orig.toLowerCase()) ?? 0) === 1
                )
            })
            .map((item) => ({
                from: item.originalName.trim(),
                to: item.teamName.trim(),
            }))

        setSaving(true)
        setError('')
        try {
            const res = await fetch(`/api/tournaments/${tournament._id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ roster: normalized, teamRenames }),
            })
            const data = (await res.json()) as { tournament?: TournamentDTO; error?: string }
            if (!res.ok || !data.tournament) {
                const msg = data.error || 'Không thể lưu danh sách tuyển thủ.'
                setError(msg)
                toast.error('Lưu danh sách thất bại', msg)
                setSaving(false)
                return
            }
            toast.success('Đã lưu danh sách tuyển thủ', `Tổng ${normalized.length} đội tham gia.`)
            onSaved(data.tournament)
        } catch {
            setError('Lỗi kết nối máy chủ.')
            toast.error('Lỗi hệ thống', 'Không thể kết nối máy chủ.')
        } finally {
            setSaving(false)
        }
    }

    const inputStyle = {
        backgroundColor: 'var(--bg-primary)',
        border: '1px solid var(--border-hover)',
        color: 'var(--text-primary)',
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm" style={{ background: 'var(--modal-overlay)' }}>
            <div
                className="w-full max-w-2xl rounded-xl p-6 shadow-2xl my-8 max-h-[92vh] overflow-y-auto"
                style={{
                    background: 'var(--modal-surface)',
                    border: '1px solid var(--card-border)',
                    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55), 0 0 30px var(--red-glow)',
                }}
            >
                <div className="flex items-center justify-between mb-4 pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
                    <h2 className="font-display font-bold text-2xl uppercase" style={{ color: 'var(--text-primary)' }}>
                        Chỉnh sửa danh sách tuyển thủ
                    </h2>
                    <button type="button" onClick={onClose} className="px-2.5 py-1 text-sm cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                        ✕
                    </button>
                </div>

                {error && (
                    <div
                        className="mb-4 px-4 py-2.5 rounded-lg text-sm"
                        style={{ backgroundColor: 'var(--red-glow)', border: '1px solid var(--red)', color: 'var(--red)' }}
                    >
                        {error}
                    </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                        Hiện có <strong>{roster.length}</strong> đội tham gia
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={downloadSampleRosterExcel}
                            className="px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                            style={{ border: '1px solid var(--border-hover)', color: 'var(--text-secondary)' }}
                        >
                            ⬇ File Excel mẫu
                        </button>
                        <label
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                            style={{ backgroundColor: '#16A34A' }}
                        >
                            📊 Import Excel
                            <input
                                type="file"
                                accept=".xlsx,.xls,.csv"
                                className="hidden"
                                onChange={(e) => void handleExcelImport(e)}
                            />
                        </label>
                    </div>
                </div>

                {/* Form thêm team */}
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.5fr_auto] gap-2 mb-4">
                    <input
                        type="text"
                        placeholder="Tên đội"
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        className="px-3 py-2 rounded-lg text-sm outline-none"
                        style={inputStyle}
                    />
                    <input
                        type="text"
                        placeholder="Thành viên (cách nhau bởi dấu phẩy)"
                        value={membersInput}
                        onChange={(e) => setMembersInput(e.target.value)}
                        className="px-3 py-2 rounded-lg text-sm outline-none"
                        style={inputStyle}
                    />
                    <button
                        type="button"
                        onClick={handleAddTeam}
                        className="px-4 py-2 rounded-lg text-xs font-display font-bold uppercase text-white cursor-pointer"
                        style={{ backgroundColor: 'var(--red)' }}
                    >
                        + Thêm
                    </button>
                </div>

                <div
                    className="max-h-72 overflow-y-auto rounded-lg p-3 space-y-2 mb-5"
                    style={{ background: 'var(--card-sub-surface)', border: '1px solid var(--card-border)' }}
                >
                    {roster.length === 0 ? (
                        <p className="text-center py-6 text-sm" style={{ color: 'var(--text-muted)' }}>
                            Chưa có đội nào trong danh sách.
                        </p>
                    ) : (
                        roster.map((team, idx) => (
                            <div
                                key={team.uid}
                                className="p-3 rounded-lg flex items-start justify-between gap-3"
                                style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
                            >
                                <div className="flex-1 min-w-0 space-y-1.5">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="font-display font-bold text-sm w-6 shrink-0"
                                            style={{ color: 'var(--text-muted)' }}
                                        >
                                            {idx + 1}.
                                        </span>
                                        <input
                                            type="text"
                                            value={team.teamName}
                                            aria-label={`Tên đội ${idx + 1}`}
                                            placeholder="Tên đội"
                                            onChange={(e) => {
                                                const nextName = e.target.value
                                                setRoster((prev) =>
                                                    prev.map((item, i) =>
                                                        i === idx ? { ...item, teamName: nextName } : item
                                                    )
                                                )
                                            }}
                                            className="flex-1 min-w-0 px-2.5 py-1 rounded font-display font-bold text-sm outline-none"
                                            style={inputStyle}
                                        />
                                    </div>
                                    <input
                                        type="text"
                                        value={team.membersText}
                                        aria-label={`Thành viên đội ${idx + 1}`}
                                        placeholder="Thành viên (cách nhau bởi dấu phẩy)"
                                        onChange={(e) => {
                                            const nextText = e.target.value
                                            setRoster((prev) =>
                                                prev.map((item, i) =>
                                                    i === idx ? { ...item, membersText: nextText } : item
                                                )
                                            )
                                        }}
                                        className="w-full px-2.5 py-1 rounded text-xs outline-none"
                                        style={inputStyle}
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setRoster((prev) => prev.filter((_, i) => i !== idx))}
                                    className="text-xs px-2 py-1 rounded cursor-pointer shrink-0"
                                    style={{ color: 'var(--red)' }}
                                >
                                    Xóa
                                </button>
                            </div>
                        ))
                    )}
                </div>

                <div className="flex items-center justify-end gap-3 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
                    <button type="button" onClick={onClose} className="btn-outline py-2 px-5 text-sm">
                        Hủy
                    </button>
                    <button type="button" disabled={saving} onClick={() => void handleSave()} className="btn-primary py-2 px-6 text-sm">
                        {saving ? 'Đang lưu...' : 'Lưu danh sách'}
                    </button>
                </div>
            </div>
        </div>
    )
}
