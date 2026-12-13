'use client'

import { useState } from 'react'
import { calculateSurvivalTeam } from '@/lib/scoring'
import { getMatchDisplayName } from '@/lib/match-utils'
import { downloadMatchLeaderboardPoster } from '@/lib/leaderboard-poster'
import { useToast } from '@/components/ui/ToastProvider'
import { MatchStatusBadge } from './StatusBadge'
import type { MatchDTO, TournamentDTO } from '@/lib/types'

interface MatchLeaderboardModalProps {
    open: boolean
    tournament: TournamentDTO
    match: MatchDTO
    canManage?: boolean
    onClose: () => void
}

/** Modal xem bảng điểm trận đấu hiển thị theo dạng Bảng xếp hạng trận. */
export default function MatchLeaderboardModal({
    open,
    tournament,
    match,
    canManage = false,
    onClose,
}: MatchLeaderboardModalProps) {
    const toast = useToast()
    const [exporting, setExporting] = useState(false)

    if (!open) return null

    const rankedTeams = (match.teams || [])
        .map((team) => calculateSurvivalTeam(team))
        .sort((a, b) => {
            const aScored = a.placement > 0 || a.totalKills > 0 ? 1 : 0
            const bScored = b.placement > 0 || b.totalKills > 0 ? 1 : 0
            if (bScored !== aScored) return bScored - aScored
            if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints
            if (b.placementPoints !== a.placementPoints) return b.placementPoints - a.placementPoints
            if (b.totalKills !== a.totalKills) return b.totalKills - a.totalKills
            if (a.placement > 0 && b.placement > 0 && a.placement !== b.placement) {
                return a.placement - b.placement
            }
            return a.teamName.localeCompare(b.teamName, 'vi')
        })

    const matchName = getMatchDisplayName(match)

    return (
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
                {/* Header */}
                <div
                    className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3.5"
                    style={{ borderBottom: '1px solid var(--border)' }}
                >
                    <div>
                        <div className="flex flex-wrap items-center gap-2.5 mb-1">
                            <h2
                                className="font-display font-bold text-2xl uppercase"
                                style={{ color: 'var(--text-primary)' }}
                            >
                                Bảng xếp hạng <span style={{ color: 'var(--red)' }}>{matchName}</span>
                            </h2>
                            <MatchStatusBadge status={match.status} />
                        </div>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            Map: <strong style={{ color: 'var(--text-secondary)' }}>{match.map}</strong> •{' '}
                            {rankedTeams.length} team • {match.playerCount || 48} người • Chế độ Sinh tồn
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        {canManage && rankedTeams.length > 0 && (
                            <button
                                type="button"
                                disabled={exporting}
                                onClick={async () => {
                                    setExporting(true)
                                    const ok = await downloadMatchLeaderboardPoster({ tournament, match })
                                    setExporting(false)
                                    if (ok) {
                                        toast.success('Đã tải ảnh BXH trận', `${matchName} — ${match.map}`)
                                    } else {
                                        toast.error('Không thể xuất ảnh BXH trận')
                                    }
                                }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-display font-bold text-xs uppercase tracking-wider cursor-pointer transition-all hover:-translate-y-0.5 disabled:opacity-60"
                                style={{
                                    backgroundColor: 'var(--red-glow)',
                                    border: '1px solid var(--red)',
                                    color: 'var(--red)',
                                }}
                            >
                                📸 {exporting ? 'Đang tạo ảnh...' : 'Tải ảnh BXH trận'}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Đóng bảng xếp hạng trận"
                            className="px-2.5 py-1 rounded text-sm cursor-pointer transition-colors hover:text-[var(--red)]"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            ✕
                        </button>
                    </div>
                </div>

                {/* Bảng xếp hạng trận */}
                <div
                    className="rounded-xl overflow-hidden mb-5"
                    style={{
                        background: 'var(--card-surface)',
                        border: '1px solid var(--card-border)',
                    }}
                >
                    {rankedTeams.length === 0 ? (
                        <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                            Trận đấu chưa có danh sách team tham gia.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr
                                        className="font-display text-xs uppercase tracking-wider"
                                        style={{
                                            background: 'var(--card-sub-surface)',
                                            color: 'var(--text-secondary)',
                                        }}
                                    >
                                        <th className="py-3.5 px-4 text-left w-16">Hạng</th>
                                        <th className="py-3.5 px-4 text-left">Tên Team</th>
                                        <th className="py-3.5 px-4 text-center">Thứ hạng</th>
                                        <th className="py-3.5 px-4 text-center">Tổng Kill</th>
                                        <th className="py-3.5 px-4 text-center">Điểm Hạng</th>
                                        <th className="py-3.5 px-4 text-right">Tổng Điểm</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rankedTeams.map((team, idx) => {
                                        const rank = idx + 1
                                        const isBooyah = team.placement === 1
                                        return (
                                            <tr
                                                key={`${team.teamName}-${idx}`}
                                                style={{ borderTop: '1px solid var(--border)' }}
                                            >
                                                <td className="py-3 px-4 font-display font-bold text-base align-top">
                                                    <span
                                                        className="inline-flex items-center justify-center w-7 h-7 rounded-md text-xs"
                                                        style={{
                                                            backgroundColor:
                                                                rank === 1
                                                                    ? 'rgba(245, 158, 11, 0.2)'
                                                                    : rank === 2
                                                                      ? 'rgba(161, 161, 170, 0.2)'
                                                                      : rank === 3
                                                                        ? 'rgba(180, 83, 9, 0.2)'
                                                                        : 'var(--card-sub-surface)',
                                                            color:
                                                                rank === 1
                                                                    ? '#FBBF24'
                                                                    : rank <= 3
                                                                      ? 'var(--text-primary)'
                                                                      : 'var(--text-muted)',
                                                        }}
                                                    >
                                                        #{rank}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div
                                                        className="font-display font-bold text-base leading-tight"
                                                        style={{ color: 'var(--text-primary)' }}
                                                    >
                                                        {team.teamName}
                                                    </div>
                                                    {team.members.length > 0 && (
                                                        <div
                                                            className="text-[11px] mt-1 leading-relaxed"
                                                            style={{ color: 'var(--text-muted)' }}
                                                        >
                                                            {team.members
                                                                .map((m) => `${m.name} (${m.kills})`)
                                                                .join(' • ')}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 text-center align-middle">
                                                    {team.placement > 0 ? (
                                                        <span
                                                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-display font-bold uppercase"
                                                            style={{
                                                                backgroundColor: isBooyah
                                                                    ? 'rgba(245, 158, 11, 0.18)'
                                                                    : 'var(--card-sub-surface)',
                                                                color: isBooyah ? '#FBBF24' : 'var(--text-primary)',
                                                                border: isBooyah
                                                                    ? '1px solid rgba(251, 191, 36, 0.4)'
                                                                    : '1px solid var(--border)',
                                                            }}
                                                        >
                                                            {isBooyah ? '🏆 Top 1 (Booyah)' : `Top ${team.placement}`}
                                                        </span>
                                                    ) : (
                                                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                                                    )}
                                                </td>
                                                <td
                                                    className="py-3 px-4 text-center font-semibold align-middle"
                                                    style={{ color: 'var(--text-primary)' }}
                                                >
                                                    {team.totalKills}
                                                </td>
                                                <td
                                                    className="py-3 px-4 text-center align-middle"
                                                    style={{ color: 'var(--text-secondary)' }}
                                                >
                                                    {team.placementPoints}
                                                </td>
                                                <td
                                                    className="py-3 px-4 text-right font-display font-bold text-lg align-middle"
                                                    style={{ color: 'var(--red)' }}
                                                >
                                                    {team.totalPoints}
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className="flex items-center justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="btn-outline py-2 px-5 text-sm"
                    >
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    )
}
