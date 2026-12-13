'use client'

import { useCallback, useState } from 'react'
import { useSession } from 'next-auth/react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { GAME_LOGO_LOOKUP } from '@/lib/constants'
import { TournamentStatusBadge } from './StatusBadge'
import MatchCard from './MatchCard'
import MatchFormModal from './MatchFormModal'
import TournamentFormModal from './TournamentFormModal'
import RosterModal from './RosterModal'
import SurvivalScoreModal from './SurvivalScoreModal'
import ClashScoreModal from './ClashScoreModal'
import ClashMatchDetailModal from './ClashMatchDetailModal'
import MatchLeaderboardModal from './MatchLeaderboardModal'
import LeaderboardTable from './LeaderboardTable'
import { getMatchDisplayName } from '@/lib/match-utils'
import { notifyRealtimeUpdate, useRealtimeSync } from '@/hooks/useRealtimeSync'
import { downloadTotalLeaderboardPoster } from '@/lib/leaderboard-poster'
import { useToast } from '@/components/ui/ToastProvider'
import EsportsBackdrop from '@/components/ui/EsportsBackdrop'
import BackButton from '@/components/ui/BackButton'
import VideoEmbedPlayer from '@/components/ui/VideoEmbedPlayer'
import type {
    ClashLeaderboardRow,
    MatchDTO,
    MvpLeaderboardRow,
    SurvivalLeaderboardRow,
    TournamentDTO,
    UserRole,
} from '@/lib/types'

interface TournamentDetailClientProps {
    initialTournament: TournamentDTO
    initialMatches: MatchDTO[]
    initialSurvivalLeaderboard: SurvivalLeaderboardRow[]
    initialClashLeaderboard: ClashLeaderboardRow[]
    initialMvpLeaderboard: MvpLeaderboardRow[]
}

export default function TournamentDetailClient({
    initialTournament,
    initialMatches,
    initialSurvivalLeaderboard,
    initialClashLeaderboard,
    initialMvpLeaderboard,
}: TournamentDetailClientProps) {
    const router = useRouter()
    const toast = useToast()
    const { data: session } = useSession()
    const role = (session?.user?.role || 'user') as UserRole
    const canManage = Boolean(session?.user) && (role === 'admin' || role === 'member')
    const isAdmin = Boolean(session?.user) && role === 'admin'

    const [tournament, setTournament] = useState<TournamentDTO>(initialTournament)
    const [matches, setMatches] = useState<MatchDTO[]>(initialMatches)
    const [survivalLeaderboard, setSurvivalLeaderboard] =
        useState<SurvivalLeaderboardRow[]>(initialSurvivalLeaderboard)
    const [clashLeaderboard, setClashLeaderboard] =
        useState<ClashLeaderboardRow[]>(initialClashLeaderboard)
    const [mvpLeaderboard, setMvpLeaderboard] =
        useState<MvpLeaderboardRow[]>(initialMvpLeaderboard)
    const [leaderboardTab, setLeaderboardTab] = useState<'overall' | 'mvp'>('overall')
    const [exportingPoster, setExportingPoster] = useState(false)

    const [mediaTab, setMediaTab] = useState<'banner' | 'video'>('banner')
    const [editTournamentOpen, setEditTournamentOpen] = useState(false)
    const [rosterOpen, setRosterOpen] = useState(false)
    const [createMatchOpen, setCreateMatchOpen] = useState(false)
    const [editingMatch, setEditingMatch] = useState<MatchDTO | null>(null)
    const [scoringMatch, setScoringMatch] = useState<MatchDTO | null>(null)
    const [viewingMatch, setViewingMatch] = useState<MatchDTO | null>(null)
    const [deletingMatch, setDeletingMatch] = useState<MatchDTO | null>(null)
    const [deletingTournament, setDeletingTournament] = useState(false)
    const [busy, setBusy] = useState(false)

    const fetchDetail = useCallback(async () => {
        try {
            const res = await fetch(`/api/tournaments/${tournament._id}`, { cache: 'no-store' })
            if (!res.ok) return
            const data = (await res.json()) as {
                tournament?: TournamentDTO
                matches?: MatchDTO[]
                survivalLeaderboard?: SurvivalLeaderboardRow[]
                clashLeaderboard?: ClashLeaderboardRow[]
                mvpLeaderboard?: MvpLeaderboardRow[]
            }
            if (data.tournament) setTournament(data.tournament)
            if (Array.isArray(data.matches)) setMatches(data.matches)
            if (Array.isArray(data.survivalLeaderboard)) {
                setSurvivalLeaderboard(data.survivalLeaderboard)
            }
            if (Array.isArray(data.clashLeaderboard)) {
                setClashLeaderboard(data.clashLeaderboard)
            }
            if (Array.isArray(data.mvpLeaderboard)) {
                setMvpLeaderboard(data.mvpLeaderboard)
            }
        } catch {
            // Bỏ qua lỗi polling tạm thời
        }
    }, [tournament._id])

    useRealtimeSync(fetchDetail, `tournament:${tournament._id}`, 8000)

    const refreshAll = () => {
        notifyRealtimeUpdate(`tournament:${tournament._id}`)
        notifyRealtimeUpdate('tournaments')
        void fetchDetail()
    }

    const handleDeleteMatch = async () => {
        if (!deletingMatch) return
        setBusy(true)
        try {
            const res = await fetch(`/api/matches/${deletingMatch._id}`, { method: 'DELETE' })
            if (res.ok) {
                toast.success(`Đã xóa ${getMatchDisplayName(deletingMatch)}`)
                setDeletingMatch(null)
                refreshAll()
            } else {
                toast.error('Xóa trận đấu thất bại')
            }
        } finally {
            setBusy(false)
        }
    }

    const handleDeleteTournament = async () => {
        setBusy(true)
        try {
            const res = await fetch(`/api/tournaments/${tournament._id}`, { method: 'DELETE' })
            if (res.ok) {
                toast.success('Đã xóa giải đấu', tournament.title)
                notifyRealtimeUpdate('tournaments')
                router.push('/tournaments')
            } else {
                toast.error('Xóa giải đấu thất bại')
            }
        } finally {
            setBusy(false)
        }
    }

    const videoUrl = tournament.videoUrl?.trim() || ''
    const hasVideo = Boolean(videoUrl)

    return (
        <div className="relative overflow-hidden pt-24 pb-20 min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
            <EsportsBackdrop variant="arena" />
            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
                {/* ── 1. Back button & Breadcrumb (Ảnh 3) ── */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                        <BackButton fallbackHref="/tournaments" />

                        <Link
                            href="/tournaments"
                            className="inline-flex items-center gap-1.5 font-display font-bold text-xs uppercase tracking-wider hover:text-[var(--red)] transition-colors"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            <span>/</span> Giải đấu
                        </Link>
                    </div>

                    <span
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-display font-bold uppercase tracking-wider"
                        style={{
                            backgroundColor: 'rgba(22, 163, 74, 0.14)',
                            color: '#22C55E',
                            border: '1px solid rgba(34, 197, 94, 0.35)',
                        }}
                    >
                        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                        Đồng bộ thời gian thực
                    </span>
                </div>

                {/* ── 2. Tên giải & Actions cho Admin / Member (Ảnh 3) ── */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                    <div>
                        <div className="flex flex-wrap items-center gap-2.5 mb-3">
                            <TournamentStatusBadge status={tournament.status} />
                            <span
                                className="inline-flex items-center gap-2 px-2.5 py-1 rounded text-xs font-display font-bold uppercase tracking-wider"
                                style={{
                                    backgroundColor: 'var(--bg-card)',
                                    border: '1px solid var(--border)',
                                    color: 'var(--text-primary)',
                                }}
                            >
                                <Image
                                    src={GAME_LOGO_LOOKUP[tournament.game] || '/icons/free-fire-logo.jpg'}
                                    alt={tournament.game}
                                    width={18}
                                    height={18}
                                    className="w-4.5 h-4.5 rounded-sm object-cover shrink-0"
                                />
                                {tournament.game}
                            </span>
                            <span
                                className="px-2.5 py-1 rounded text-xs font-display font-semibold"
                                style={{
                                    backgroundColor: 'var(--red-glow)',
                                    color: 'var(--red)',
                                }}
                            >
                                {tournament.mode === 'survival' ? 'Sinh tồn' : 'Tử chiến'} • {tournament.format}
                            </span>
                        </div>
                        <h1
                            className="font-display font-bold text-3xl sm:text-5xl leading-tight"
                            style={{ color: 'var(--text-primary)' }}
                        >
                            {tournament.title}
                        </h1>
                    </div>

                    {canManage && (
                        <div className="flex flex-wrap items-center gap-2.5">
                            <button
                                type="button"
                                onClick={() => setEditTournamentOpen(true)}
                                className="btn-outline py-2 px-4 text-xs"
                            >
                                ✏️ Chỉnh sửa giải đấu
                            </button>
                            <button
                                type="button"
                                onClick={() => setRosterOpen(true)}
                                className="btn-outline py-2 px-4 text-xs"
                            >
                                👥 Chỉnh sửa DS tuyển thủ ({tournament.roster.length})
                            </button>
                            {isAdmin && (
                                <button
                                    type="button"
                                    onClick={() => setDeletingTournament(true)}
                                    className="px-3.5 py-2 rounded font-display font-bold text-xs uppercase cursor-pointer"
                                    style={{
                                        border: '1px solid rgba(239,68,68,0.45)',
                                        color: 'var(--red)',
                                    }}
                                >
                                    Xóa giải
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* ── 3. Khối Ảnh / Video (Ảnh 3) ── */}
                <section aria-label="Ảnh và Video giải đấu">
                    {hasVideo && (
                        <div className="flex items-center gap-2 mb-3">
                            <button
                                type="button"
                                onClick={() => setMediaTab('banner')}
                                className="px-3.5 py-1.5 rounded-lg text-xs font-display font-bold uppercase cursor-pointer"
                                style={{
                                    backgroundColor: mediaTab === 'banner' ? 'var(--red)' : 'var(--bg-card)',
                                    color: mediaTab === 'banner' ? '#fff' : 'var(--text-secondary)',
                                    border: '1px solid var(--border)',
                                }}
                            >
                                🖼️ Banner giải đấu
                            </button>
                            <button
                                type="button"
                                onClick={() => setMediaTab('video')}
                                className="px-3.5 py-1.5 rounded-lg text-xs font-display font-bold uppercase cursor-pointer"
                                style={{
                                    backgroundColor: mediaTab === 'video' ? 'var(--red)' : 'var(--bg-card)',
                                    color: mediaTab === 'video' ? '#fff' : 'var(--text-secondary)',
                                    border: '1px solid var(--border)',
                                }}
                            >
                                🎬 Video / Livestream
                            </button>
                        </div>
                    )}

                    <div
                        className="relative aspect-[16/7] max-h-[420px] min-h-[220px] w-full rounded-2xl overflow-hidden shadow-xl"
                        style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
                    >
                        {mediaTab === 'video' && hasVideo ? (
                            <VideoEmbedPlayer url={videoUrl} title={tournament.title} />
                        ) : (
                            <img
                                src={tournament.themeImage || tournament.bannerImage || '/images/tournaments/ff-banner.svg'}
                                alt={tournament.title}
                                className="w-full h-full object-cover"
                            />
                        )}
                    </div>
                </section>

                {/* ── 4. Thông tin giải đấu + Danh sách tuyển thủ cho Admin/Member (Ảnh 3) ── */}
                <section
                    className={`grid grid-cols-1 ${canManage ? 'lg:grid-cols-3' : ''} gap-6`}
                    aria-label="Thông tin giải đấu"
                >
                    <div
                        className={`${canManage ? 'lg:col-span-2' : ''} p-6 rounded-xl backdrop-blur-md`}
                        style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
                    >
                        <h2 className="font-display font-bold text-xl uppercase mb-3" style={{ color: 'var(--text-primary)' }}>
                            Thông tin giải đấu
                        </h2>
                        <p className="text-sm leading-relaxed whitespace-pre-line mb-5" style={{ color: 'var(--text-secondary)' }}>
                            {tournament.description ||
                                'Giải đấu chính thức thuộc hệ thống sự kiện ITEC ESports CLB. Tất cả kết quả trận đấu và điểm số bảng xếp hạng được cập nhật minh bạch theo thời gian thực.'}
                        </p>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
                            {[
                                { label: 'Bộ môn', value: tournament.game },
                                { label: 'Thể thức', value: tournament.format },
                                { label: 'Chế độ', value: tournament.mode === 'survival' ? 'Sinh tồn' : 'Tử chiến' },
                                { label: 'Tổng số trận', value: `${matches.length} trận` },
                            ].map((info) => (
                                <div
                                    key={info.label}
                                    className="p-3 rounded-lg"
                                    style={{ background: 'var(--card-sub-surface)', border: '1px solid var(--border)' }}
                                >
                                    <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                                        {info.label}
                                    </div>
                                    <div className="font-display font-bold text-sm mt-1 truncate" style={{ color: 'var(--text-primary)' }}>
                                        {info.value}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Danh sách tuyển thủ chỉ hiển thị khu vực quản trị cho Admin & Member */}
                    {canManage && (
                        <div
                            className="p-6 rounded-xl flex flex-col backdrop-blur-md"
                            style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
                        >
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <h2 className="font-display font-bold text-xl uppercase" style={{ color: 'var(--text-primary)' }}>
                                    Danh sách tuyển thủ
                                </h2>
                                <button
                                    type="button"
                                    onClick={() => setRosterOpen(true)}
                                    className="text-xs font-display font-bold uppercase cursor-pointer"
                                    style={{ color: 'var(--red)' }}
                                >
                                    Chỉnh sửa
                                </button>
                            </div>

                            {tournament.roster.length === 0 ? (
                                <p className="text-xs leading-relaxed my-auto" style={{ color: 'var(--text-muted)' }}>
                                    Chưa có danh sách tuyển thủ. Nhấn &ldquo;Chỉnh sửa&rdquo; để nhập thủ công hoặc import từ file Excel.
                                </p>
                            ) : (
                                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                                    {tournament.roster.map((team, idx) => (
                                        <div
                                            key={`${team.teamName}-${idx}`}
                                            className="p-2.5 rounded-lg text-xs"
                                            style={{ background: 'var(--card-sub-surface)', border: '1px solid var(--card-border)' }}
                                        >
                                            <div className="font-display font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                                                {idx + 1}. {team.teamName}
                                            </div>
                                            <div className="mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                                                {team.members.join(' • ')}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </section>

                {/* ── 5. Trận đấu (Ảnh 3, 4, 5) ── */}
                <section aria-label="Danh sách trận đấu">
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                        <div>
                            <h2 className="font-display font-bold text-2xl sm:text-3xl uppercase" style={{ color: 'var(--text-primary)' }}>
                                Trận đấu <span style={{ color: 'var(--red)' }}>({matches.length})</span>
                            </h2>
                            <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                                {tournament.mode === 'survival'
                                    ? 'Chế độ Sinh tồn — mỗi trận đấu trên 1 bản đồ riêng biệt'
                                    : 'Chế độ Đối kháng — tỷ số cập nhật trực tiếp theo từng ván BO'}
                            </p>
                        </div>

                        {canManage && (
                            <button
                                type="button"
                                onClick={() => setCreateMatchOpen(true)}
                                className="btn-primary py-2 px-5 text-sm"
                            >
                                + Tạo trận đấu
                            </button>
                        )}
                    </div>

                    {matches.length === 0 ? (
                        <div
                            className="text-center py-12 px-6 rounded-xl backdrop-blur-md"
                            style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
                        >
                            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                                Chưa có trận đấu nào trong giải này.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {matches.map((match) => (
                                <MatchCard
                                    key={match._id}
                                    match={match}
                                    canManage={canManage}
                                    onViewDetails={(m) => setViewingMatch(m)}
                                    onUpdateScore={(m) => {
                                        if (
                                            m.mode === 'clash_squad' &&
                                            ((m.bestOf ?? 1) > 1 || (m.games?.length ?? 0) > 0)
                                        ) {
                                            setViewingMatch(m)
                                            return
                                        }
                                        if (m.status === 'upcoming') return
                                        setScoringMatch(m)
                                    }}
                                    onEdit={(m) => setEditingMatch(m)}
                                    onDelete={(m) => setDeletingMatch(m)}
                                />
                            ))}
                        </div>
                    )}
                </section>

                {/* ── 6. Bảng xếp hạng tổng & MVP (Ảnh 3) ── */}
                <section aria-label="Bảng xếp hạng">
                    <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
                        <div>
                            <h2 className="font-display font-bold text-2xl sm:text-3xl uppercase" style={{ color: 'var(--text-primary)' }}>
                                {leaderboardTab === 'mvp' ? (
                                    <>
                                        Bảng xếp hạng <span style={{ color: 'var(--red)' }}>MVP</span>
                                    </>
                                ) : (
                                    <>
                                        Bảng xếp hạng <span style={{ color: 'var(--red)' }}>tổng</span>
                                    </>
                                )}
                            </h2>
                            <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                                {leaderboardTab === 'mvp'
                                    ? 'Bảng tổng hợp số kill của từng tuyển thủ qua các trận đấu — nhiều kill hơn xếp trên.'
                                    : 'Tự động đồng bộ và cộng dồn kết quả từ tất cả các trận đấu trong giải.'}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <div
                                className="inline-flex rounded-lg p-1"
                                style={{
                                    background: 'var(--card-sub-surface)',
                                    border: '1px solid var(--card-border)',
                                }}
                            >
                                <button
                                    type="button"
                                    onClick={() => setLeaderboardTab('overall')}
                                    className="px-3.5 py-1.5 rounded-md font-display font-bold text-xs uppercase tracking-wider cursor-pointer transition-colors"
                                    style={{
                                        backgroundColor: leaderboardTab === 'overall' ? 'var(--red)' : 'transparent',
                                        color: leaderboardTab === 'overall' ? '#FFFFFF' : 'var(--text-secondary)',
                                    }}
                                >
                                    🏆 BXH Tổng
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setLeaderboardTab('mvp')}
                                    className="px-3.5 py-1.5 rounded-md font-display font-bold text-xs uppercase tracking-wider cursor-pointer transition-colors"
                                    style={{
                                        backgroundColor: leaderboardTab === 'mvp' ? 'var(--red)' : 'transparent',
                                        color: leaderboardTab === 'mvp' ? '#FFFFFF' : 'var(--text-secondary)',
                                    }}
                                >
                                    ⚡ MVP
                                </button>
                            </div>

                            {canManage && (
                                <button
                                    type="button"
                                    disabled={
                                        exportingPoster ||
                                        (leaderboardTab === 'mvp'
                                            ? mvpLeaderboard.length === 0
                                            : tournament.mode === 'survival'
                                              ? survivalLeaderboard.length === 0
                                              : clashLeaderboard.length === 0)
                                    }
                                    onClick={async () => {
                                        setExportingPoster(true)
                                        const ok = await downloadTotalLeaderboardPoster({
                                            tournament,
                                            tab: leaderboardTab,
                                            survivalRows: survivalLeaderboard,
                                            clashRows: clashLeaderboard,
                                            mvpRows: mvpLeaderboard,
                                        })
                                        setExportingPoster(false)
                                        if (ok) {
                                            toast.success(
                                                leaderboardTab === 'mvp' ? 'Đã tải ảnh BXH MVP' : 'Đã tải ảnh BXH tổng',
                                                tournament.title
                                            )
                                        } else {
                                            toast.error('Chưa có dữ liệu để xuất ảnh bảng xếp hạng')
                                        }
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-display font-bold text-xs uppercase tracking-wider cursor-pointer transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
                                    style={{
                                        backgroundColor: 'var(--red-glow)',
                                        border: '1px solid var(--red)',
                                        color: 'var(--red)',
                                    }}
                                >
                                    📸 {exportingPoster ? 'Đang tạo ảnh...' : 'Tải ảnh BXH'}
                                </button>
                            )}
                        </div>
                    </div>

                    <LeaderboardTable
                        mode={tournament.mode}
                        survivalRows={survivalLeaderboard}
                        clashRows={clashLeaderboard}
                        mvpRows={mvpLeaderboard}
                        activeTab={leaderboardTab}
                    />
                </section>
            </div>

            {/* ── Modals ── */}
            {editTournamentOpen && (
                <TournamentFormModal
                    open={editTournamentOpen}
                    initial={tournament}
                    onClose={() => setEditTournamentOpen(false)}
                    onSaved={() => {
                        setEditTournamentOpen(false)
                        refreshAll()
                    }}
                />
            )}

            {rosterOpen && (
                <RosterModal
                    open={rosterOpen}
                    tournament={tournament}
                    onClose={() => setRosterOpen(false)}
                    onSaved={() => {
                        setRosterOpen(false)
                        refreshAll()
                    }}
                />
            )}

            {createMatchOpen && (
                <MatchFormModal
                    open={createMatchOpen}
                    tournament={tournament}
                    currentMatchCount={matches.length}
                    onClose={() => setCreateMatchOpen(false)}
                    onSaved={(savedMatch) => {
                        setCreateMatchOpen(false)
                        if (savedMatch) {
                            setMatches((prev) => [...prev, savedMatch])
                        }
                        refreshAll()
                        if (
                            savedMatch &&
                            savedMatch.mode === 'clash_squad' &&
                            (savedMatch.bestOf ?? 1) > 1
                        ) {
                            setViewingMatch(savedMatch)
                        }
                    }}
                />
            )}

            {editingMatch && (
                <MatchFormModal
                    open={Boolean(editingMatch)}
                    tournament={tournament}
                    currentMatchCount={matches.length}
                    initial={editingMatch}
                    onClose={() => setEditingMatch(null)}
                    onSaved={() => {
                        setEditingMatch(null)
                        refreshAll()
                    }}
                />
            )}

            {scoringMatch && scoringMatch.mode === 'survival' && (
                <SurvivalScoreModal
                    open={Boolean(scoringMatch)}
                    match={scoringMatch}
                    onClose={() => setScoringMatch(null)}
                    onUpdated={() => {
                        setScoringMatch(null)
                        refreshAll()
                    }}
                />
            )}

            {scoringMatch && scoringMatch.mode === 'clash_squad' && (
                <ClashScoreModal
                    open={Boolean(scoringMatch)}
                    match={scoringMatch}
                    roster={tournament.roster}
                    onClose={() => setScoringMatch(null)}
                    onUpdated={() => {
                        setScoringMatch(null)
                        refreshAll()
                    }}
                />
            )}

            {viewingMatch && viewingMatch.mode === 'survival' && (
                <MatchLeaderboardModal
                    open={Boolean(viewingMatch)}
                    tournament={tournament}
                    match={viewingMatch}
                    canManage={canManage}
                    onClose={() => setViewingMatch(null)}
                />
            )}

            {viewingMatch && viewingMatch.mode === 'clash_squad' && (
                <ClashMatchDetailModal
                    open={Boolean(viewingMatch)}
                    tournament={tournament}
                    match={matches.find((m) => m._id === viewingMatch._id) ?? viewingMatch}
                    canManage={canManage}
                    onClose={() => setViewingMatch(null)}
                    onUpdated={(updatedMatch) => {
                        if (updatedMatch) {
                            setMatches((prev) =>
                                prev.map((m) =>
                                    m._id === updatedMatch._id ? updatedMatch : m
                                )
                            )
                            setViewingMatch(updatedMatch)
                        }
                        refreshAll()
                    }}
                />
            )}

            {/* Confirm delete match */}
            {deletingMatch && (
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
                            Xóa {getMatchDisplayName(deletingMatch)}?
                        </h3>
                        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                            Hành động này sẽ xóa trận đấu và cập nhật lại Bảng xếp hạng tổng.
                        </p>
                        <div className="flex justify-center gap-3">
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => setDeletingMatch(null)}
                                className="btn-outline py-2 px-5 text-sm"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleDeleteMatch()}
                                className="btn-primary py-2 px-5 text-sm"
                            >
                                {busy ? 'Đang xóa...' : 'Xóa trận'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirm delete tournament */}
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
                            Xóa giải đấu này?
                        </h3>
                        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                            Toàn bộ trận đấu và kết quả trong <strong>{tournament.title}</strong> sẽ bị xóa vĩnh viễn.
                        </p>
                        <div className="flex justify-center gap-3">
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => setDeletingTournament(false)}
                                className="btn-outline py-2 px-5 text-sm"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleDeleteTournament()}
                                className="btn-primary py-2 px-5 text-sm"
                            >
                                {busy ? 'Đang xóa...' : 'Xác nhận xóa'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
