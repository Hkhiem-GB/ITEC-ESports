'use client'

import { useState } from 'react'
import { BEST_OF_OPTIONS, FREE_FIRE_MAPS } from '@/lib/constants'
import { downloadSampleRosterExcel, parseTeamsExcel } from '@/lib/excel'
import { getMatchDisplayName } from '@/lib/match-utils'
import CustomSelect, { type SelectOption } from '@/components/ui/CustomSelect'
import { useToast } from '@/components/ui/ToastProvider'
import type {
    FreeFireMap,
    MatchDTO,
    MatchStatus,
    RosterTeam,
    TournamentDTO,
} from '@/lib/types'

const MATCH_STATUS_OPTIONS: Array<SelectOption<MatchStatus>> = [
    { value: 'upcoming', label: 'Sắp diễn ra', dotColor: '#FACC15' },
    { value: 'ongoing', label: 'Đang diễn ra', dotColor: '#22C55E' },
    { value: 'completed', label: 'Đã diễn ra', dotColor: '#71717A' },
]

interface MatchFormModalProps {
    open: boolean
    tournament: TournamentDTO
    currentMatchCount: number
    initial?: MatchDTO | null
    onClose: () => void
    onSaved: (savedMatch?: MatchDTO) => void
}

export default function MatchFormModal({
    open,
    tournament,
    currentMatchCount,
    initial,
    onClose,
    onSaved,
}: MatchFormModalProps) {
    const isEdit = Boolean(initial)
    const toast = useToast()
    const isSurvival = tournament.mode === 'survival'
    const isTournamentUpcoming = tournament.status === 'upcoming'
    const allowedStatusOptions = isTournamentUpcoming
        ? MATCH_STATUS_OPTIONS.filter((opt) => opt.value === 'upcoming')
        : MATCH_STATUS_OPTIONS

    const [matchName, setMatchName] = useState<string>(
        initial ? initial.matchName?.trim() || `Trận ${initial.matchNumber}` : ''
    )
    const [selectedMap, setSelectedMap] = useState<FreeFireMap>(
        initial?.games?.[0]?.map ?? initial?.map ?? 'Đảo Quân Sự'
    )
    const [status, setStatus] = useState<MatchStatus>(
        isTournamentUpcoming ? 'upcoming' : (initial?.status ?? 'upcoming')
    )

    // Survival state
    const [playerCount, setPlayerCount] = useState<number>(initial?.playerCount ?? 48)
    const [teams, setTeams] = useState<
        Array<RosterTeam & { uid: string; membersText: string; originalIndex?: number }>
    >(() => {
        if (initial?.teams && initial.teams.length > 0) {
            return initial.teams.map((t, idx) => ({
                uid: `init-${idx}`,
                originalIndex: idx,
                teamName: t.teamName,
                members: t.members.map((m) => m.name),
                membersText: t.members.map((m) => m.name).join(', '),
            }))
        }
        return tournament.roster.map((t, idx) => ({
            uid: `roster-${idx}`,
            teamName: t.teamName,
            members: [...t.members],
            membersText: t.members.join(', '),
        }))
    })
    const [manualTeamName, setManualTeamName] = useState('')
    const [manualMembers, setManualMembers] = useState('')

    // Clash Squad state
    const [bestOf, setBestOf] = useState<number>(initial?.bestOf ?? 3)
    const [teamA, setTeamA] = useState<string>(initial?.teamA ?? '')
    const [teamB, setTeamB] = useState<string>(initial?.teamB ?? '')
    const [membersAText, setMembersAText] = useState<string>(() =>
        (initial?.membersA || []).map((m) => m.name).join(', ')
    )
    const [membersBText, setMembersBText] = useState<string>(() =>
        (initial?.membersB || []).map((m) => m.name).join(', ')
    )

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
                setError('File Excel không có dữ liệu hợp lệ (cần cột Tên team và Tên thành viên).')
                toast.error('Import Excel thất bại', 'Không tìm thấy cột Tên team và Tên thành viên.')
                return
            }
            setTeams(
                parsed.map((t, idx) => ({
                    ...t,
                    uid: `excel-${Date.now()}-${idx}`,
                    membersText: t.members.join(', '),
                }))
            )
            const count = parsed.reduce((sum, t) => sum + t.members.length, 0)
            if (count > 0) setPlayerCount(count)
            setError('')
            toast.success('Import Excel thành công', `Đã nạp ${parsed.length} team (${count} tuyển thủ).`)
        } catch {
            setError('Không thể đọc file Excel. Vui lòng kiểm tra định dạng .xlsx/.xls/.csv.')
            toast.error('Import Excel thất bại', 'Định dạng file không hợp lệ.')
        }
    }

    const handleAddManualTeam = () => {
        const name = manualTeamName.trim()
        if (!name) return
        const members = manualMembers
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        const resolvedMembers =
            members.length > 0 ? members : [`${name} 1`, `${name} 2`, `${name} 3`, `${name} 4`]
        setTeams((prev) => [
            ...prev,
            {
                uid: `manual-${Date.now()}-${prev.length}`,
                teamName: name,
                members: resolvedMembers,
                membersText: resolvedMembers.join(', '),
            },
        ])
        setManualTeamName('')
        setManualMembers('')
    }

    const parseMemberNames = (text: string): string[] =>
        text
            .split(/[,;\n]+/)
            .map((s) => s.trim())
            .filter(Boolean)

    const findRosterMembers = (teamName: string) => {
        const clean = teamName.trim().toLowerCase()
        if (!clean) return []
        return (
            tournament.roster.find((t) => t.teamName.toLowerCase() === clean)?.members || []
        )
    }

    const handleTeamNameChange = (side: 'A' | 'B', nextName: string) => {
        const matched = findRosterMembers(nextName)
        if (side === 'A') {
            setTeamA(nextName)
            if (!membersAText.trim() && matched.length > 0) {
                setMembersAText(matched.join(', '))
            }
        } else {
            setTeamB(nextName)
            if (!membersBText.trim() && matched.length > 0) {
                setMembersBText(matched.join(', '))
            }
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        const cleanMatchName = matchName.trim()
        if (!cleanMatchName) {
            setError('Vui lòng nhập tên trận đấu.')
            return
        }
        if (isSurvival) {
            const seenTeams = new Set<string>()
            for (const t of teams) {
                const clean = t.teamName.trim()
                if (!clean) {
                    setError('Tên team trong trận đấu không được để trống.')
                    return
                }
                const key = clean.toLowerCase()
                if (seenTeams.has(key)) {
                    setError(`Tên team "${clean}" bị trùng trong cùng 1 trận.`)
                    return
                }
                seenTeams.add(key)
            }
        }

        setSaving(true)
        setError('')
        try {
            const url = isEdit && initial
                ? `/api/matches/${initial._id}`
                : `/api/tournaments/${tournament._id}/matches`
            const method = isEdit ? 'PATCH' : 'POST'

            const normalizedSurvivalTeams = teams.map((t) => ({
                ...t,
                teamName: t.teamName.trim(),
                members: parseMemberNames(t.membersText),
            }))

            const payload = isSurvival
                ? {
                      ...(isEdit && initial ? { matchNumber: initial.matchNumber } : {}),
                      matchName: cleanMatchName,
                      map: selectedMap,
                      status,
                      playerCount,
                      teams: isEdit
                          ? normalizedSurvivalTeams.map((t) => {
                                const existing =
                                    (t.originalIndex !== undefined
                                        ? initial?.teams?.[t.originalIndex]
                                        : undefined) ??
                                    initial?.teams?.find(
                                        (old) => old.teamName.toLowerCase() === t.teamName.toLowerCase()
                                    )
                                return {
                                    teamName: t.teamName,
                                    placement: existing?.placement ?? 0,
                                    members: t.members.map((memberName, mIdx) => {
                                        const oldMember =
                                            existing?.members.find(
                                                (m) => m.name.toLowerCase() === memberName.toLowerCase()
                                            ) ?? existing?.members[mIdx]
                                        return {
                                            name: memberName,
                                            kills: oldMember?.kills ?? 0,
                                        }
                                    }),
                                }
                            })
                          : normalizedSurvivalTeams.map((t) => ({
                                teamName: t.teamName,
                                members: t.members,
                            })),
                  }
                : {
                      ...(isEdit && initial ? { matchNumber: initial.matchNumber } : {}),
                      matchName: cleanMatchName,
                      ...(bestOf === 1 ? { map: selectedMap } : {}),
                      status,
                      bestOf,
                      teamA: teamA.trim(),
                      teamB: teamB.trim(),
                      membersA: parseMemberNames(membersAText).map((name) => {
                          const old = initial?.membersA?.find(
                              (m) => m.name.toLowerCase() === name.toLowerCase()
                          )
                          return { name, kills: old?.kills ?? 0 }
                      }),
                      membersB: parseMemberNames(membersBText).map((name) => {
                          const old = initial?.membersB?.find(
                              (m) => m.name.toLowerCase() === name.toLowerCase()
                          )
                          return { name, kills: old?.kills ?? 0 }
                      }),
                  }

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            })
            const data = (await res.json()) as { match?: MatchDTO; error?: string }
            if (!res.ok) {
                const msg = data.error || 'Không thể lưu trận đấu.'
                setError(msg)
                toast.error('Lưu trận đấu thất bại', msg)
                setSaving(false)
                return
            }
            toast.success(
                isEdit ? `Đã cập nhật ${cleanMatchName}` : `Đã tạo ${cleanMatchName}`,
                isSurvival || bestOf === 1
                    ? `Map: ${selectedMap}`
                    : `Thể thức BO${bestOf} — Tạo từng game đấu trong chi tiết trận`
            )
            onSaved(data.match)
        } catch {
            setError('Lỗi kết nối máy chủ.')
            toast.error('Lỗi hệ thống', 'Không thể kết nối máy chủ.')
        } finally {
            setSaving(false)
        }
    }

    const inputClass = 'w-full px-3.5 py-2.5 rounded-lg text-sm outline-none'
    const inputStyle = {
        backgroundColor: 'var(--bg-primary)',
        border: '1px solid var(--border-hover)',
        color: 'var(--text-primary)',
    }

    const renderMapSelector = (label: string) => (
        <div>
            <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                {label}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {FREE_FIRE_MAPS.map((mapItem) => {
                    const active = selectedMap === mapItem.name
                    return (
                        <button
                            key={mapItem.name}
                            type="button"
                            onClick={() => setSelectedMap(mapItem.name)}
                            className="rounded-lg overflow-hidden text-left transition-all cursor-pointer"
                            style={{
                                border: `2px solid ${active ? 'var(--red)' : 'var(--border)'}`,
                                backgroundColor: active ? 'var(--red-glow)' : 'var(--bg-primary)',
                            }}
                        >
                            <img src={mapItem.image} alt={mapItem.name} className="w-full h-16 object-cover" />
                            <div className="p-2">
                                <div className="font-display font-bold text-xs" style={{ color: 'var(--text-primary)' }}>
                                    {mapItem.name}
                                </div>
                            </div>
                        </button>
                    )
                })}
            </div>
        </div>
    )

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
                <div className="flex items-center justify-between mb-5 pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
                    <h2 className="font-display font-bold text-2xl uppercase" style={{ color: 'var(--text-primary)' }}>
                        {isEdit && initial ? `Chỉnh sửa ${getMatchDisplayName(initial)}` : 'Tạo trận đấu mới'}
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

                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Tên trận đấu + Trạng thái */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                                Tên trận đấu *
                            </label>
                            <input
                                type="text"
                                value={matchName}
                                onChange={(e) => setMatchName(e.target.value)}
                                placeholder={`VD: Trận ${currentMatchCount + 1}, Tứ kết 1, Chung kết...`}
                                className={inputClass}
                                style={inputStyle}
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                                Trạng thái trận đấu *
                            </label>
                            <CustomSelect
                                value={status}
                                options={allowedStatusOptions}
                                onChange={setStatus}
                                ariaLabel="Trạng thái trận đấu"
                            />
                            {isTournamentUpcoming && (
                                <p className="text-[11px] mt-1" style={{ color: 'var(--red)' }}>
                                    Giải đấu đang Sắp diễn ra — trận đấu chỉ có thể ở trạng thái Sắp diễn ra.
                                </p>
                            )}
                        </div>
                    </div>

                    {isSurvival ? (
                        <div className="space-y-4 pt-2" style={{ borderTop: '1px solid var(--border)' }}>
                            {/* Chọn 1 Map duy nhất cho chế độ Sinh tồn */}
                            {renderMapSelector('Chọn bản đồ (chỉ chọn 1 map cho trận đấu) *')}
                            <div>
                                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                                    Số lượng tuyển thủ
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    value={playerCount}
                                    onChange={(e) => setPlayerCount(Math.max(1, Number(e.target.value) || 1))}
                                    className={inputClass}
                                    style={inputStyle}
                                />
                            </div>

                            {/* Import Excel danh sách team & tuyển thủ */}
                            <div>
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                    <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                                        Danh sách Team &amp; Tuyển thủ ({teams.length} team)
                                    </label>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={downloadSampleRosterExcel}
                                            className="px-2.5 py-1 rounded text-xs cursor-pointer"
                                            style={{
                                                border: '1px solid var(--border-hover)',
                                                color: 'var(--text-secondary)',
                                            }}
                                        >
                                            ⬇ Tải file Excel mẫu
                                        </button>
                                        {tournament.roster.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setTeams(
                                                        tournament.roster.map((t, idx) => ({
                                                            uid: `roster-${Date.now()}-${idx}`,
                                                            teamName: t.teamName,
                                                            members: [...t.members],
                                                            membersText: t.members.join(', '),
                                                        }))
                                                    )
                                                }
                                                className="px-2.5 py-1 rounded text-xs cursor-pointer"
                                                style={{
                                                    border: '1px solid var(--border-hover)',
                                                    color: 'var(--text-primary)',
                                                }}
                                            >
                                                Lấy từ DS giải
                                            </button>
                                        )}
                                        <label
                                            className="px-3 py-1 rounded text-xs font-semibold text-white cursor-pointer"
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

                                {/* Thêm nhanh thủ công */}
                                <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2 mb-3">
                                    <input
                                        type="text"
                                        placeholder="Tên team"
                                        value={manualTeamName}
                                        onChange={(e) => setManualTeamName(e.target.value)}
                                        className={inputClass}
                                        style={inputStyle}
                                    />
                                    <input
                                        type="text"
                                        placeholder="Thành viên (ngăn cách dấu phẩy)"
                                        value={manualMembers}
                                        onChange={(e) => setManualMembers(e.target.value)}
                                        className={inputClass}
                                        style={inputStyle}
                                    />
                                    <button
                                        type="button"
                                        onClick={handleAddManualTeam}
                                        className="px-3 py-2 rounded-lg text-xs font-display font-bold uppercase cursor-pointer"
                                        style={{ backgroundColor: 'var(--red)', color: '#fff' }}
                                    >
                                        + Thêm
                                    </button>
                                </div>

                                {teams.length > 0 ? (
                                    <div
                                        className="max-h-56 overflow-y-auto rounded-lg p-3 space-y-2"
                                        style={{ background: 'var(--card-sub-surface)', border: '1px solid var(--card-border)' }}
                                    >
                                        {teams.map((t, idx) => (
                                            <div
                                                key={t.uid}
                                                className="flex items-start justify-between gap-2 text-xs p-2 rounded-lg"
                                                style={{ background: 'var(--card-surface)', border: '1px solid var(--border)' }}
                                            >
                                                <div className="flex-1 min-w-0 space-y-1.5">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-display font-bold w-5 shrink-0" style={{ color: 'var(--text-muted)' }}>
                                                            {idx + 1}.
                                                        </span>
                                                        <input
                                                            type="text"
                                                            value={t.teamName}
                                                            aria-label={`Tên team ${idx + 1}`}
                                                            placeholder="Tên team"
                                                            onChange={(e) => {
                                                                const nextName = e.target.value
                                                                setTeams((prev) =>
                                                                    prev.map((item, i) =>
                                                                        i === idx ? { ...item, teamName: nextName } : item
                                                                    )
                                                                )
                                                            }}
                                                            className="flex-1 min-w-0 px-2 py-1 rounded font-display font-bold text-xs outline-none"
                                                            style={inputStyle}
                                                        />
                                                    </div>
                                                    <input
                                                        type="text"
                                                        value={t.membersText}
                                                        aria-label={`Thành viên team ${idx + 1}`}
                                                        placeholder="Thành viên (ngăn cách dấu phẩy)"
                                                        onChange={(e) => {
                                                            const nextText = e.target.value
                                                            setTeams((prev) =>
                                                                prev.map((item, i) =>
                                                                    i === idx ? { ...item, membersText: nextText } : item
                                                                )
                                                            )
                                                        }}
                                                        className="w-full px-2 py-1 rounded text-[11px] outline-none"
                                                        style={inputStyle}
                                                    />
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setTeams((prev) => prev.filter((_, i) => i !== idx))
                                                    }
                                                    className="text-red-500 cursor-pointer px-1.5 py-1 shrink-0"
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                        Chưa có đội nào. Hãy import file Excel gồm cột <strong>Tên team</strong> và <strong>Tên thành viên</strong>.
                                    </p>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4 pt-2" style={{ borderTop: '1px solid var(--border)' }}>
                            <div>
                                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                                    Số lượng game đấu (Best of) *
                                </label>
                                <div className="flex flex-wrap items-center gap-2">
                                    {BEST_OF_OPTIONS.map((bo) => (
                                        <button
                                            key={bo}
                                            type="button"
                                            onClick={() => setBestOf(bo)}
                                            className="px-3.5 py-2 rounded-lg text-xs font-display font-bold uppercase cursor-pointer"
                                            style={{
                                                backgroundColor: bestOf === bo ? 'var(--red)' : 'var(--bg-primary)',
                                                color: bestOf === bo ? '#fff' : 'var(--text-primary)',
                                                border: `1px solid ${bestOf === bo ? 'var(--red)' : 'var(--border-hover)'}`,
                                            }}
                                        >
                                            BO{bo}
                                        </button>
                                    ))}
                                    <input
                                        type="number"
                                        min={1}
                                        value={bestOf}
                                        onChange={(e) => setBestOf(Math.max(1, Number(e.target.value) || 1))}
                                        className="w-24 px-3 py-2 rounded-lg text-sm outline-none"
                                        style={inputStyle}
                                    />
                                </div>
                            </div>

                            {bestOf === 1 ? (
                                renderMapSelector('Chọn bản đồ (BO1) *')
                            ) : (
                                <div
                                    className="rounded-lg px-3.5 py-2.5 text-xs leading-relaxed"
                                    style={{
                                        backgroundColor: 'var(--bg-primary)',
                                        border: '1px solid var(--border)',
                                        color: 'var(--text-secondary)',
                                    }}
                                >
                                    🗺️ Với thể thức <strong style={{ color: 'var(--text-primary)' }}>BO{bestOf}</strong>, các game đấu sẽ thi đấu trên tối đa {bestOf} bản đồ khác nhau.{' '}
                                    {isEdit
                                        ? 'Bạn có thể tạo hoặc chỉnh sửa map từng game trong mục Chi tiết trận đấu.'
                                        : 'Sau khi tạo trận đấu, hệ thống sẽ chuyển vào Chi tiết trận đấu để bạn tạo từng game và chọn map riêng.'}
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-2.5">
                                    <div>
                                        <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                                            Tên Đội A
                                        </label>
                                        <input
                                            type="text"
                                            value={teamA}
                                            onChange={(e) => handleTeamNameChange('A', e.target.value)}
                                            placeholder="VD: Alpha"
                                            list="tournament-roster-teams"
                                            className={inputClass}
                                            style={inputStyle}
                                        />
                                    </div>
                                    <div>
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                                                Thành viên Đội A (cách nhau bởi dấu phẩy)
                                            </label>
                                            {findRosterMembers(teamA).length > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => setMembersAText(findRosterMembers(teamA).join(', '))}
                                                    className="text-[11px] font-display font-bold uppercase cursor-pointer hover:underline"
                                                    style={{ color: 'var(--red)' }}
                                                >
                                                    Lấy từ DS giải
                                                </button>
                                            )}
                                        </div>
                                        <input
                                            type="text"
                                            value={membersAText}
                                            onChange={(e) => setMembersAText(e.target.value)}
                                            placeholder="VD: Tuyển thủ 1, Tuyển thủ 2, Tuyển thủ 3, Tuyển thủ 4"
                                            className={inputClass}
                                            style={inputStyle}
                                        />
                                        {parseMemberNames(membersAText).length > 0 && (
                                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                                                {parseMemberNames(membersAText).map((name, i) => (
                                                    <span
                                                        key={`a-${name}-${i}`}
                                                        className="px-2 py-0.5 rounded text-[11px]"
                                                        style={{
                                                            background: 'var(--card-sub-surface)',
                                                            border: '1px solid var(--border)',
                                                            color: 'var(--text-primary)',
                                                        }}
                                                    >
                                                        {name}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-2.5">
                                    <div>
                                        <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                                            Tên Đội B
                                        </label>
                                        <input
                                            type="text"
                                            value={teamB}
                                            onChange={(e) => handleTeamNameChange('B', e.target.value)}
                                            placeholder="VD: Phoenix"
                                            list="tournament-roster-teams"
                                            className={inputClass}
                                            style={inputStyle}
                                        />
                                    </div>
                                    <div>
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                                                Thành viên Đội B (cách nhau bởi dấu phẩy)
                                            </label>
                                            {findRosterMembers(teamB).length > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => setMembersBText(findRosterMembers(teamB).join(', '))}
                                                    className="text-[11px] font-display font-bold uppercase cursor-pointer hover:underline"
                                                    style={{ color: 'var(--red)' }}
                                                >
                                                    Lấy từ DS giải
                                                </button>
                                            )}
                                        </div>
                                        <input
                                            type="text"
                                            value={membersBText}
                                            onChange={(e) => setMembersBText(e.target.value)}
                                            placeholder="VD: Tuyển thủ 1, Tuyển thủ 2, Tuyển thủ 3, Tuyển thủ 4"
                                            className={inputClass}
                                            style={inputStyle}
                                        />
                                        {parseMemberNames(membersBText).length > 0 && (
                                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                                                {parseMemberNames(membersBText).map((name, i) => (
                                                    <span
                                                        key={`b-${name}-${i}`}
                                                        className="px-2 py-0.5 rounded text-[11px]"
                                                        style={{
                                                            background: 'var(--card-sub-surface)',
                                                            border: '1px solid var(--border)',
                                                            color: 'var(--text-primary)',
                                                        }}
                                                    >
                                                        {name}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <datalist id="tournament-roster-teams">
                                    {tournament.roster.map((t) => (
                                        <option key={t.teamName} value={t.teamName} />
                                    ))}
                                </datalist>
                            </div>
                        </div>
                    )}

                    <div className="flex items-center justify-end gap-3 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
                        <button type="button" onClick={onClose} className="btn-outline py-2 px-5 text-sm">
                            Hủy
                        </button>
                        <button type="submit" disabled={saving} className="btn-primary py-2 px-6 text-sm">
                            {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo trận đấu'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
