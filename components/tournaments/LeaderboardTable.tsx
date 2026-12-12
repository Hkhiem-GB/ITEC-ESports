import type {
    ClashLeaderboardRow,
    MvpLeaderboardRow,
    SurvivalLeaderboardRow,
    TournamentMode,
} from '@/lib/types'

interface LeaderboardTableProps {
    mode: TournamentMode
    survivalRows: SurvivalLeaderboardRow[]
    clashRows: ClashLeaderboardRow[]
    mvpRows?: MvpLeaderboardRow[]
    activeTab?: 'overall' | 'mvp'
}

export default function LeaderboardTable({
    mode,
    survivalRows,
    clashRows,
    mvpRows = [],
    activeTab = 'overall',
}: LeaderboardTableProps) {
    if (activeTab === 'mvp') {
        return (
            <div
                className="rounded-xl overflow-hidden backdrop-blur-md"
                style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
            >
                {mvpRows.length === 0 ? (
                    <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                        Chưa có dữ liệu kill của tuyển thủ. Bảng MVP sẽ tự động cập nhật sau khi nhập kết quả trận đấu.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr
                                    className="font-display text-xs uppercase tracking-wider"
                                    style={{ background: 'var(--card-sub-surface)', color: 'var(--text-secondary)' }}
                                >
                                    <th className="py-3.5 px-4 text-left w-16">Hạng</th>
                                    <th className="py-3.5 px-4 text-left">Tuyển thủ</th>
                                    <th className="py-3.5 px-4 text-left">Đội tuyển</th>
                                    <th className="py-3.5 px-4 text-center">Số trận</th>
                                    <th className="py-3.5 px-4 text-center">TB Kill/Trận</th>
                                    <th className="py-3.5 px-4 text-right">Tổng Kill</th>
                                </tr>
                            </thead>
                            <tbody>
                                {mvpRows.map((row) => (
                                    <tr
                                        key={`${row.playerName}-${row.teamName}`}
                                        style={{ borderTop: '1px solid var(--border)' }}
                                    >
                                        <td className="py-3 px-4 font-display font-bold text-base">
                                            <span
                                                className="inline-flex items-center justify-center w-7 h-7 rounded-md text-xs"
                                                style={{
                                                    backgroundColor:
                                                        row.rank === 1
                                                            ? 'rgba(245, 158, 11, 0.22)'
                                                            : row.rank === 2
                                                              ? 'rgba(161, 161, 170, 0.2)'
                                                              : row.rank === 3
                                                                ? 'rgba(180, 83, 9, 0.2)'
                                                                : 'var(--card-sub-surface)',
                                                    color:
                                                        row.rank === 1
                                                            ? '#FBBF24'
                                                            : row.rank <= 3
                                                              ? 'var(--text-primary)'
                                                              : 'var(--text-muted)',
                                                }}
                                            >
                                                #{row.rank}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
                                            <span className="inline-flex items-center gap-2">
                                                {row.playerName}
                                                {row.rank === 1 && row.totalKills > 0 && (
                                                    <span
                                                        className="px-2 py-0.5 rounded text-[10px] font-display font-bold uppercase"
                                                        style={{
                                                            backgroundColor: 'rgba(245, 158, 11, 0.18)',
                                                            color: '#FBBF24',
                                                            border: '1px solid rgba(251, 191, 36, 0.4)',
                                                        }}
                                                    >
                                                        ⚡ MVP
                                                    </span>
                                                )}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                                            {row.teamName || '—'}
                                        </td>
                                        <td className="py-3 px-4 text-center" style={{ color: 'var(--text-secondary)' }}>
                                            {row.matchesPlayed}
                                        </td>
                                        <td className="py-3 px-4 text-center" style={{ color: 'var(--text-primary)' }}>
                                            {row.avgKills}
                                        </td>
                                        <td className="py-3 px-4 text-right font-display font-bold text-lg" style={{ color: 'var(--red)' }}>
                                            {row.totalKills}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        )
    }

    if (mode === 'survival') {
        return (
            <div
                className="rounded-xl overflow-hidden backdrop-blur-md"
                style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
            >
                {survivalRows.length === 0 ? (
                    <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                        Chưa có dữ liệu điểm số. Bảng xếp hạng tổng sẽ tự động đồng bộ sau khi cập nhật trận đấu.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr
                                    className="font-display text-xs uppercase tracking-wider"
                                    style={{ background: 'var(--card-sub-surface)', color: 'var(--text-secondary)' }}
                                >
                                    <th className="py-3.5 px-4 text-left w-16">Hạng</th>
                                    <th className="py-3.5 px-4 text-left">Tên Team</th>
                                    <th className="py-3.5 px-4 text-center">Số trận</th>
                                    <th className="py-3.5 px-4 text-center">Booyah</th>
                                    <th className="py-3.5 px-4 text-center">Tổng Kill</th>
                                    <th className="py-3.5 px-4 text-center">Điểm Hạng</th>
                                    <th className="py-3.5 px-4 text-right">Tổng Điểm</th>
                                </tr>
                            </thead>
                            <tbody>
                                {survivalRows.map((row) => (
                                    <tr
                                        key={row.teamName}
                                        style={{ borderTop: '1px solid var(--border)' }}
                                    >
                                        <td className="py-3 px-4 font-display font-bold text-base">
                                            <span
                                                className="inline-flex items-center justify-center w-7 h-7 rounded-md text-xs"
                                                style={{
                                                    backgroundColor:
                                                        row.rank === 1
                                                            ? 'rgba(245, 158, 11, 0.2)'
                                                            : row.rank === 2
                                                              ? 'rgba(161, 161, 170, 0.2)'
                                                              : row.rank === 3
                                                                ? 'rgba(180, 83, 9, 0.2)'
                                                                : 'var(--card-sub-surface)',
                                                    color:
                                                        row.rank === 1
                                                            ? '#FBBF24'
                                                            : row.rank <= 3
                                                              ? 'var(--text-primary)'
                                                              : 'var(--text-muted)',
                                                }}
                                            >
                                                #{row.rank}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
                                            {row.teamName}
                                        </td>
                                        <td className="py-3 px-4 text-center" style={{ color: 'var(--text-secondary)' }}>
                                            {row.matchesPlayed}
                                        </td>
                                        <td className="py-3 px-4 text-center font-semibold text-amber-400">
                                            {row.booyahs}
                                        </td>
                                        <td className="py-3 px-4 text-center" style={{ color: 'var(--text-primary)' }}>
                                            {row.totalKills}
                                        </td>
                                        <td className="py-3 px-4 text-center" style={{ color: 'var(--text-secondary)' }}>
                                            {row.totalPlacementPoints}
                                        </td>
                                        <td className="py-3 px-4 text-right font-display font-bold text-lg" style={{ color: 'var(--red)' }}>
                                            {row.totalPoints}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        )
    }

    return (
        <div
            className="rounded-xl overflow-hidden backdrop-blur-md"
            style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
        >
            {clashRows.length === 0 ? (
                <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                    Chưa có kết quả đối kháng. Bảng xếp hạng tổng sẽ tự động đồng bộ sau khi cập nhật tỷ số trận đấu.
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr
                                className="font-display text-xs uppercase tracking-wider"
                                style={{ background: 'var(--card-sub-surface)', color: 'var(--text-secondary)' }}
                            >
                                <th className="py-3.5 px-4 text-left w-16">Hạng</th>
                                <th className="py-3.5 px-4 text-left">Tên Đội</th>
                                <th className="py-3.5 px-4 text-center">Số trận</th>
                                <th className="py-3.5 px-4 text-center">Thắng</th>
                                <th className="py-3.5 px-4 text-center">Thua</th>
                                <th className="py-3.5 px-4 text-center">Hiệu số ván</th>
                                <th className="py-3.5 px-4 text-right">Điểm</th>
                            </tr>
                        </thead>
                        <tbody>
                            {clashRows.map((row) => (
                                <tr key={row.teamName} style={{ borderTop: '1px solid var(--border)' }}>
                                    <td className="py-3 px-4 font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
                                        #{row.rank}
                                    </td>
                                    <td className="py-3 px-4 font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
                                        {row.teamName}
                                    </td>
                                    <td className="py-3 px-4 text-center" style={{ color: 'var(--text-secondary)' }}>
                                        {row.matchesPlayed}
                                    </td>
                                    <td className="py-3 px-4 text-center font-semibold text-green-500">
                                        {row.wins}
                                    </td>
                                    <td className="py-3 px-4 text-center" style={{ color: 'var(--text-secondary)' }}>
                                        {row.losses}
                                    </td>
                                    <td className="py-3 px-4 text-center" style={{ color: 'var(--text-primary)' }}>
                                        {row.roundDiff > 0 ? `+${row.roundDiff}` : row.roundDiff} ({row.roundsWon}-{row.roundsLost})
                                    </td>
                                    <td className="py-3 px-4 text-right font-display font-bold text-lg" style={{ color: 'var(--red)' }}>
                                        {row.points}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}
