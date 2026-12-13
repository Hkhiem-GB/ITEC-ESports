'use client'

import { useState } from 'react'
import { FREE_FIRE_MAPS, MAP_IMAGE_LOOKUP } from '@/lib/constants'
import { getClashTeamDisplayName, getMatchDisplayName } from '@/lib/match-utils'
import CustomSelect, { type SelectOption } from '@/components/ui/CustomSelect'
import { useToast } from '@/components/ui/ToastProvider'
import { MatchStatusBadge } from './StatusBadge'
import ClashScoreModal, { type ClashScoreSavePayload } from './ClashScoreModal'
import type {
    ClashGame,
    FreeFireMap,
    MatchDTO,
    MatchStatus,
    TournamentDTO,
} from '@/lib/types'

const STATUS_OPTIONS: Array<SelectOption<MatchStatus>> = [
    { value: 'upcoming', label: 'Sắp diễn ra', dotColor: '#FACC15' },
    { value: 'ongoing', label: 'Đang diễn ra', dotColor: '#22C55E' },
    { value: 'completed', label: 'Đã diễn ra', dotColor: '#71717A' },
]

interface ClashMatchDetailModalProps {
    open: boolean
    tournament: TournamentDTO
    match: MatchDTO
    canManage: boolean
    onClose: () => void
    onUpdated: (updatedMatch?: MatchDTO) => void
}

export default function ClashMatchDetailModal({
    open,
    tournament,
    match,
    canManage,
    onClose,
    onUpdated,
}: ClashMatchDetailModalProps) {
    const toast = useToast()
    const bestOf = Math.max(1, match.bestOf || 3)
    const games = match.games || []
    const isTournamentUpcoming = tournament.status === 'upcoming'
    const isMatchUpcoming = match.status === 'upcoming'

    const [gameEditorMode, setGameEditorMode] = useState<'closed' | 'create' | 'edit'>('closed')
    const [editingGameIndex, setEditingGameIndex] = useState<number | null>(null)
    const [draftMap, setDraftMap] = useState<FreeFireMap>('Đảo Quân Sự')
    const [draftGameStatus, setDraftGameStatus] = useState<MatchStatus>('upcoming')
    const [scoringGameIndex, setScoringGameIndex] = useState<number | null>(null)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    if (!open) return null

    const matchName = getMatchDisplayName(match)
    const teamAName = getClashTeamDisplayName(match.teamA)
    const teamBName = getClashTeamDisplayName(match.teamB)
    const scoreA = match.scoreA ?? 0
    const scoreB = match.scoreB ?? 0

    const getUsedMapInfo = (excludeIdx: number | null) => {
        const used = new Map<FreeFireMap, number>()
        games.forEach((g, idx) => {
            if (idx !== excludeIdx) {
                used.set(g.map, g.gameNumber)
            }
        })
        return used
    }

    const pickFirstUnusedMap = (excludeIdx: number | null): FreeFireMap => {
        const used = getUsedMapInfo(excludeIdx)
        const unused = FREE_FIRE_MAPS.find((m) => !used.has(m.name))
        return unused?.name ?? FREE_FIRE_MAPS[0].name
    }

    const openCreateGameForm = () => {
        setError('')
        setEditingGameIndex(null)
        setDraftMap(pickFirstUnusedMap(null))
        setDraftGameStatus(
            isTournamentUpcoming || isMatchUpcoming ? 'upcoming' : 'ongoing'
        )
        setGameEditorMode('create')
    }

    const openEditGameForm = (idx: number) => {
        const target = games[idx]
        if (!target) return
        setError('')
        setEditingGameIndex(idx)
        setDraftMap(target.map)
        setDraftGameStatus(target.status)
        setGameEditorMode('edit')
    }

    const persistMatchPatch = async (
        payload: {
            status?: MatchStatus
            games?: ClashGame[]
        },
        successTitle?: string,
        successDesc?: string
    ): Promise<MatchDTO | null> => {
        setBusy(true)
        setError('')
        try {
            const res = await fetch(`/api/matches/${match._id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            })
            const data = (await res.json()) as { match?: MatchDTO; error?: string }
            if (!res.ok || !data.match) {
                const msg = data.error || 'Không thể lưu thay đổi trận đấu.'
                setError(msg)
                toast.error('Thao tác thất bại', msg)
                return null
            }
            if (successTitle) {
                toast.success(successTitle, successDesc)
            }
            onUpdated(data.match)
            return data.match
        } catch {
            const msg = 'Lỗi kết nối máy chủ.'
            setError(msg)
            toast.error('Lỗi hệ thống', msg)
            return null
        } finally {
            setBusy(false)
        }
    }

    const handleSaveGameForm = async (e: React.FormEvent) => {
        e.preventDefault()

        const nextGames = [...games]
        if (gameEditorMode === 'create') {
            nextGames.push({
                gameNumber: games.length + 1,
                map: draftMap,
                status: draftGameStatus,
                scoreA: 0,
                scoreB: 0,
                membersA: (match.membersA || []).map((m) => ({ name: m.name, kills: 0 })),
                membersB: (match.membersB || []).map((m) => ({ name: m.name, kills: 0 })),
            })
        } else if (gameEditorMode === 'edit' && editingGameIndex !== null) {
            const existing = nextGames[editingGameIndex]
            if (!existing) return
            nextGames[editingGameIndex] = {
                ...existing,
                map: draftMap,
                status: draftGameStatus,
            }
        }

        const effectiveMatchStatus =
            isMatchUpcoming && draftGameStatus !== 'upcoming' && !isTournamentUpcoming
                ? 'ongoing'
                : undefined

        const saved = await persistMatchPatch(
            {
                ...(effectiveMatchStatus ? { status: effectiveMatchStatus } : {}),
                games: nextGames,
            },
            gameEditorMode === 'create'
                ? `Đã tạo Game ${nextGames.length}`
                : `Đã cập nhật Game ${(editingGameIndex ?? 0) + 1}`,
            `Bản đồ: ${draftMap}`
        )
        if (saved) {
            setGameEditorMode('closed')
            setEditingGameIndex(null)
        }
    }

    const handleDeleteGame = async (idx: number) => {
        const target = games[idx]
        if (!target) return
        const nextGames = games
            .filter((_, i) => i !== idx)
            .map((g, i) => ({ ...g, gameNumber: i + 1 }))

        await persistMatchPatch(
            { games: nextGames },
            `Đã xóa Game ${target.gameNumber}`,
            `Bản đồ: ${target.map}`
        )
    }

    const handleSaveGameScore = async (
        idx: number,
        payload: ClashScoreSavePayload
    ) => {
        const target = games[idx]
        if (!target) return
        const nextGames = games.map((g, i) =>
            i === idx
                ? {
                      ...g,
                      scoreA: payload.scoreA,
                      scoreB: payload.scoreB,
                      status: payload.status,
                      membersA: payload.membersA,
                      membersB: payload.membersB,
                  }
                : g
        )

        const res = await fetch(`/api/matches/${match._id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ...(isMatchUpcoming && !isTournamentUpcoming ? { status: 'ongoing' } : {}),
                games: nextGames,
            }),
        })
        const data = (await res.json()) as { match?: MatchDTO; error?: string }
        if (!res.ok || !data.match) {
            throw new Error(data.error || 'Không thể cập nhật điểm game đấu.')
        }
        toast.success(
            `Đã cập nhật Game ${target.gameNumber} (${target.map})`,
            `${teamAName} ${payload.scoreA} — ${payload.scoreB} ${teamBName}`
        )
        onUpdated(data.match)
    }

    const usedMaps = getUsedMapInfo(gameEditorMode === 'edit' ? editingGameIndex : null)
    const allMapsAlreadyUsed = usedMaps.size >= FREE_FIRE_MAPS.length
    const scoringGame = scoringGameIndex !== null ? games[scoringGameIndex] : null
    const allowedGameStatusOptions =
        isTournamentUpcoming || isMatchUpcoming
            ? STATUS_OPTIONS.filter((opt) => opt.value === 'upcoming')
            : STATUS_OPTIONS

    return (
        <>
            <div
                className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm"
                style={{ background: 'var(--modal-overlay)' }}
                onClick={onClose}
            >
                <div
                    className="w-full max-w-4xl rounded-xl p-6 shadow-2xl my-8 max-h-[92vh] overflow-y-auto"
                    style={{
                        background: 'var(--modal-surface)',
                        border: '1px solid var(--card-border)',
                        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55), 0 0 30px var(--red-glow)',
                    }}
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Breadcrumb: Vòng đấu -> Trận đấu -> Round đấu */}
                    <div
                        className="flex flex-wrap items-center gap-1.5 text-[11px] font-display font-semibold uppercase tracking-wider mb-3"
                        style={{ color: 'var(--text-muted)' }}
                    >
                        <span className="truncate max-w-[200px]">{tournament.title}</span>
                        <span>›</span>
                        <span className="truncate max-w-[180px]" style={{ color: 'var(--text-secondary)' }}>
                            {matchName}
                        </span>
                        <span>›</span>
                        <span style={{ color: 'var(--red)' }}>Game / Round đấu</span>
                    </div>

                    {/* Header */}
                    <div
                        className="flex flex-wrap items-start justify-between gap-4 mb-5 pb-4"
                        style={{ borderBottom: '1px solid var(--border)' }}
                    >
                        <div>
                            <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                                <span
                                    className="px-2.5 py-1 rounded text-xs font-display font-bold uppercase tracking-wider"
                                    style={{
                                        backgroundColor: 'var(--red-glow)',
                                        color: 'var(--red)',
                                        border: '1px solid var(--red)',
                                    }}
                                >
                                    BO{bestOf}
                                </span>
                                <h2
                                    className="font-display font-bold text-2xl uppercase"
                                    style={{ color: 'var(--text-primary)' }}
                                >
                                    {matchName}
                                </h2>
                                <MatchStatusBadge status={match.status} />
                            </div>
                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                {teamAName} vs {teamBName} • Đã tạo{' '}
                                <strong style={{ color: 'var(--text-secondary)' }}>
                                    {games.length}/{bestOf}
                                </strong>{' '}
                                game đấu
                            </p>
                        </div>

                        <div className="flex items-center gap-2.5">
                            {canManage && !isTournamentUpcoming && (
                                <div className="w-40">
                                    <CustomSelect
                                        value={match.status}
                                        options={STATUS_OPTIONS}
                                        compact
                                        ariaLabel="Trạng thái trận đấu"
                                        onChange={(nextStatus) => {
                                            if (nextStatus === match.status) return
                                            void persistMatchPatch(
                                                { status: nextStatus },
                                                'Đã cập nhật trạng thái trận đấu'
                                            )
                                        }}
                                    />
                                </div>
                            )}
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Đóng chi tiết trận đấu"
                                className="px-2.5 py-1 rounded text-sm cursor-pointer transition-colors hover:text-[var(--red)]"
                                style={{ color: 'var(--text-secondary)' }}
                            >
                                ✕
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div
                            className="mb-4 px-4 py-2.5 rounded-lg text-sm"
                            style={{
                                backgroundColor: 'var(--red-glow)',
                                border: '1px solid var(--red)',
                                color: 'var(--red)',
                            }}
                        >
                            {error}
                        </div>
                    )}

                    {/* Series Scoreboard */}
                    <div
                        className="rounded-xl p-5 mb-6 text-center"
                        style={{
                            background: 'var(--card-sub-surface)',
                            border: '1px solid var(--card-border)',
                        }}
                    >
                        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                            <div className="text-right">
                                <div
                                    className="font-display font-bold text-lg sm:text-2xl truncate"
                                    style={{ color: 'var(--text-primary)' }}
                                >
                                    {teamAName}
                                </div>
                            </div>

                            <div className="flex items-center justify-center gap-3 px-3">
                                <span
                                    className="font-display font-bold text-4xl sm:text-5xl tabular-nums"
                                    style={{
                                        color:
                                            scoreA >= scoreB
                                                ? 'var(--text-primary)'
                                                : 'var(--text-muted)',
                                    }}
                                >
                                    {scoreA}
                                </span>
                                <span
                                    className="font-display font-bold text-2xl"
                                    style={{ color: 'var(--red)' }}
                                >
                                    —
                                </span>
                                <span
                                    className="font-display font-bold text-4xl sm:text-5xl tabular-nums"
                                    style={{
                                        color:
                                            scoreB >= scoreA
                                                ? 'var(--text-primary)'
                                                : 'var(--text-muted)',
                                    }}
                                >
                                    {scoreB}
                                </span>
                            </div>

                            <div className="text-left">
                                <div
                                    className="font-display font-bold text-lg sm:text-2xl truncate"
                                    style={{ color: 'var(--text-primary)' }}
                                >
                                    {teamBName}
                                </div>
                            </div>
                        </div>

                        <p className="text-[11px] mt-2" style={{ color: 'var(--text-muted)' }}>
                            {games.length > 0
                                ? `Tỷ số trận đấu được tự động cộng từ kết quả các game đã hoàn thành (BO${bestOf} — thắng ${Math.floor(bestOf / 2) + 1} game).`
                                : `Chưa có game đấu chi tiết nào được tạo cho thể thức BO${bestOf}.`}
                        </p>
                    </div>

                    {/* Section Header: Games / Rounds */}
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                        <div>
                            <h3
                                className="font-display font-bold text-lg uppercase"
                                style={{ color: 'var(--text-primary)' }}
                            >
                                Các Game đấu / Round đấu{' '}
                                <span style={{ color: 'var(--red)' }}>
                                    ({games.length}/{bestOf})
                                </span>
                            </h3>
                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                Mỗi game đấu trong series BO{bestOf} được gán một bản đồ riêng biệt.
                            </p>
                        </div>

                        {canManage && games.length < bestOf && gameEditorMode === 'closed' && (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={openCreateGameForm}
                                className="btn-primary py-2 px-4 text-xs"
                            >
                                + Tạo game đấu
                            </button>
                        )}
                    </div>

                    {/* Inline Form: Create / Edit Game */}
                    {canManage && gameEditorMode !== 'closed' && (
                        <form
                            onSubmit={handleSaveGameForm}
                            className="rounded-xl p-4 mb-5 space-y-4"
                            style={{
                                background: 'var(--bg-secondary)',
                                border: '1px solid var(--red)',
                            }}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <h4
                                    className="font-display font-bold text-base uppercase"
                                    style={{ color: 'var(--text-primary)' }}
                                >
                                    {gameEditorMode === 'create'
                                        ? `Tạo Game ${games.length + 1}`
                                        : `Chỉnh sửa Game ${(editingGameIndex ?? 0) + 1}`}
                                </h4>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setGameEditorMode('closed')
                                        setEditingGameIndex(null)
                                    }}
                                    className="text-xs px-2 py-1 cursor-pointer"
                                    style={{ color: 'var(--text-muted)' }}
                                >
                                    ✕ Đóng
                                </button>
                            </div>

                            <div>
                                <label
                                    className="block text-xs font-medium mb-2"
                                    style={{ color: 'var(--text-secondary)' }}
                                >
                                    Chọn bản đồ cho game đấu *
                                </label>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                                    {FREE_FIRE_MAPS.map((mapItem) => {
                                        const active = draftMap === mapItem.name
                                        const usedInGame = usedMaps.get(mapItem.name)
                                        const disabled =
                                            Boolean(usedInGame) && !allMapsAlreadyUsed

                                        return (
                                            <button
                                                key={mapItem.name}
                                                type="button"
                                                disabled={disabled}
                                                onClick={() => setDraftMap(mapItem.name)}
                                                className="rounded-lg overflow-hidden text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                                                style={{
                                                    border: `2px solid ${active ? 'var(--red)' : 'var(--border)'}`,
                                                    backgroundColor: active
                                                        ? 'var(--red-glow)'
                                                        : 'var(--bg-primary)',
                                                }}
                                            >
                                                <div className="relative">
                                                    <img
                                                        src={mapItem.image}
                                                        alt={mapItem.name}
                                                        className="w-full h-14 object-cover"
                                                    />
                                                    {usedInGame && (
                                                        <span
                                                            className="absolute top-1 right-1 px-1.5 py-0.5 rounded text-[10px] font-display font-bold uppercase"
                                                            style={{
                                                                backgroundColor: 'rgba(0,0,0,0.78)',
                                                                color: '#FACC15',
                                                            }}
                                                        >
                                                            Game {usedInGame}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="p-2">
                                                    <div
                                                        className="font-display font-bold text-xs truncate"
                                                        style={{ color: 'var(--text-primary)' }}
                                                    >
                                                        {mapItem.name}
                                                    </div>
                                                </div>
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                                <div>
                                    <label
                                        className="block text-xs font-medium mb-1.5"
                                        style={{ color: 'var(--text-secondary)' }}
                                    >
                                        Trạng thái game đấu
                                    </label>
                                    <CustomSelect
                                        value={draftGameStatus}
                                        options={allowedGameStatusOptions}
                                        compact
                                        onChange={setDraftGameStatus}
                                        ariaLabel="Trạng thái game đấu"
                                    />
                                    {(isTournamentUpcoming || isMatchUpcoming) && (
                                        <p
                                            className="text-[11px] mt-1"
                                            style={{ color: 'var(--text-muted)' }}
                                        >
                                            {isTournamentUpcoming
                                                ? 'Giải đấu đang Sắp diễn ra — game đấu chỉ có thể ở trạng thái Sắp diễn ra.'
                                                : 'Trận đấu đang Sắp diễn ra — chuyển trạng thái trận ở góc trên để cập nhật điểm.'}
                                        </p>
                                    )}
                                </div>

                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => {
                                            setGameEditorMode('closed')
                                            setEditingGameIndex(null)
                                        }}
                                        className="btn-outline py-2 px-4 text-xs"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={busy}
                                        className="btn-primary py-2 px-5 text-xs"
                                    >
                                        {busy
                                            ? 'Đang lưu...'
                                            : gameEditorMode === 'create'
                                              ? 'Lưu game đấu'
                                              : 'Lưu thay đổi'}
                                    </button>
                                </div>
                            </div>
                        </form>
                    )}

                    {/* Games List */}
                    {games.length === 0 ? (
                        <div
                            className="rounded-xl py-10 px-6 text-center"
                            style={{
                                background: 'var(--card-surface)',
                                border: '1px dashed var(--border-hover)',
                            }}
                        >
                            <div className="text-3xl mb-2">🗺️</div>
                            <p
                                className="font-display font-bold text-base uppercase mb-1"
                                style={{ color: 'var(--text-primary)' }}
                            >
                                Chưa có game đấu nào trong trận BO{bestOf}
                            </p>
                            <p
                                className="text-xs max-w-md mx-auto mb-4"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                Hãy tạo từng game đấu (Game 1, Game 2...) và chọn bản đồ thi đấu riêng cho mỗi game.
                            </p>
                            {canManage && gameEditorMode === 'closed' && (
                                <button
                                    type="button"
                                    onClick={openCreateGameForm}
                                    className="btn-primary py-2 px-5 text-xs"
                                >
                                    + Tạo game đấu đầu tiên
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {games.map((g, idx) => {
                                const mapImg =
                                    MAP_IMAGE_LOOKUP[g.map] || '/images/maps/dao-quan-su.jpg'
                                const gameKillsA = (g.membersA || []).reduce(
                                    (sum, m) => sum + (m.kills || 0),
                                    0
                                )
                                const gameKillsB = (g.membersB || []).reduce(
                                    (sum, m) => sum + (m.kills || 0),
                                    0
                                )
                                const winner =
                                    g.status === 'completed' && g.scoreA !== g.scoreB
                                        ? g.scoreA > g.scoreB
                                            ? teamAName
                                            : teamBName
                                        : null

                                return (
                                    <div
                                        key={`game-${g.gameNumber}-${idx}`}
                                        className="rounded-xl p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                                        style={{
                                            background: 'var(--card-surface)',
                                            border: '1px solid var(--card-border)',
                                        }}
                                    >
                                        {/* Map & Game Number */}
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            <img
                                                src={mapImg}
                                                alt={g.map}
                                                className="w-20 h-12 rounded-lg object-cover shrink-0"
                                                style={{ border: '1px solid var(--border)' }}
                                            />
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                                    <span
                                                        className="font-display font-bold text-sm uppercase"
                                                        style={{ color: 'var(--text-primary)' }}
                                                    >
                                                        Game {g.gameNumber}
                                                    </span>
                                                    <MatchStatusBadge status={g.status} />
                                                    {winner && (
                                                        <span
                                                            className="px-2 py-0.5 rounded text-[10px] font-display font-bold uppercase"
                                                            style={{
                                                                backgroundColor:
                                                                    'rgba(245, 158, 11, 0.16)',
                                                                color: '#FBBF24',
                                                                border: '1px solid rgba(251, 191, 36, 0.35)',
                                                            }}
                                                        >
                                                            🏆 {winner}
                                                        </span>
                                                    )}
                                                </div>
                                                <div
                                                    className="text-xs truncate"
                                                    style={{ color: 'var(--text-secondary)' }}
                                                >
                                                    🗺️ {g.map}
                                                    {(gameKillsA > 0 || gameKillsB > 0) && (
                                                        <span
                                                            className="ml-2"
                                                            style={{ color: 'var(--text-muted)' }}
                                                        >
                                                            • Kill: {gameKillsA} - {gameKillsB}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Game Round Score */}
                                        <div className="flex items-center justify-between md:justify-end gap-4">
                                            <div
                                                className="px-3.5 py-2 rounded-lg flex items-center gap-2.5 text-sm font-display font-bold"
                                                style={{
                                                    background: 'var(--card-sub-surface)',
                                                    border: '1px solid var(--border)',
                                                }}
                                            >
                                                <span
                                                    className="truncate max-w-[90px]"
                                                    style={{ color: 'var(--text-secondary)' }}
                                                >
                                                    {teamAName}
                                                </span>
                                                <span
                                                    className="text-lg tabular-nums"
                                                    style={{ color: 'var(--text-primary)' }}
                                                >
                                                    {g.scoreA}
                                                </span>
                                                <span style={{ color: 'var(--red)' }}>—</span>
                                                <span
                                                    className="text-lg tabular-nums"
                                                    style={{ color: 'var(--text-primary)' }}
                                                >
                                                    {g.scoreB}
                                                </span>
                                                <span
                                                    className="truncate max-w-[90px]"
                                                    style={{ color: 'var(--text-secondary)' }}
                                                >
                                                    {teamBName}
                                                </span>
                                            </div>

                                            {canManage && (
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    {!isTournamentUpcoming && (
                                                        <button
                                                            type="button"
                                                            disabled={busy || isMatchUpcoming}
                                                            title={
                                                                isMatchUpcoming
                                                                    ? 'Chuyển trạng thái trận sang Đang diễn ra để nhập điểm'
                                                                    : 'Cập nhật tỷ số & kill cho game này'
                                                            }
                                                            onClick={() => setScoringGameIndex(idx)}
                                                            className="px-2.5 py-1.5 rounded text-xs font-display font-bold uppercase text-white cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                                            style={{ backgroundColor: '#16A34A' }}
                                                        >
                                                            Cập nhật
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() => openEditGameForm(idx)}
                                                        className="px-2.5 py-1.5 rounded text-xs font-display font-semibold uppercase cursor-pointer"
                                                        style={{
                                                            border: '1px solid var(--border-hover)',
                                                            color: 'var(--text-primary)',
                                                        }}
                                                    >
                                                        Sửa map
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() => void handleDeleteGame(idx)}
                                                        className="px-2.5 py-1.5 rounded text-xs font-display font-semibold uppercase cursor-pointer"
                                                        style={{
                                                            border: '1px solid rgba(239,68,68,0.4)',
                                                            color: 'var(--red)',
                                                        }}
                                                    >
                                                        Xóa
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            </div>

            {scoringGame && scoringGameIndex !== null && (
                <ClashScoreModal
                    open={true}
                    match={match}
                    roster={tournament.roster}
                    customTitle={`Cập nhật Game ${scoringGame.gameNumber}`}
                    customSubtitle={`${matchName} • BO${bestOf} • ${scoringGame.map}`}
                    initialScoreA={scoringGame.scoreA}
                    initialScoreB={scoringGame.scoreB}
                    initialStatus={scoringGame.status}
                    initialMembersA={
                        scoringGame.membersA?.length
                            ? scoringGame.membersA
                            : match.membersA
                    }
                    initialMembersB={
                        scoringGame.membersB?.length
                            ? scoringGame.membersB
                            : match.membersB
                    }
                    onSaveCustom={(payload) =>
                        handleSaveGameScore(scoringGameIndex, payload)
                    }
                    onClose={() => setScoringGameIndex(null)}
                    onUpdated={() => setScoringGameIndex(null)}
                />
            )}
        </>
    )
}
