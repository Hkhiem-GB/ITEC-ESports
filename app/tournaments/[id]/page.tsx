import Link from 'next/link'
import TournamentDetailClient from '@/components/tournaments/TournamentDetailClient'
import EsportsBackdrop from '@/components/ui/EsportsBackdrop'
import { getTournamentDetailData } from '@/lib/tournament-queries'

export const dynamic = 'force-dynamic'

export default async function TournamentDetailPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = await params
    const data = await getTournamentDetailData(id)

    if (!data) {
        return (
            <div
                className="relative overflow-hidden min-h-screen pt-32 pb-20 px-4 text-center"
                style={{ backgroundColor: 'var(--bg-primary)' }}
            >
                <EsportsBackdrop variant="arena" />
                <div className="relative z-10 max-w-md mx-auto p-8 rounded-xl" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                    <h1 className="font-display font-bold text-2xl mb-2" style={{ color: 'var(--text-primary)' }}>
                        Không tìm thấy giải đấu
                    </h1>
                    <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                        Giải đấu không tồn tại hoặc đã bị xóa.
                    </p>
                    <Link href="/tournaments" className="btn-primary py-2.5 px-5 text-sm">
                        ← Quay lại danh sách giải đấu
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <TournamentDetailClient
            initialTournament={data.tournament}
            initialMatches={data.matches}
            initialSurvivalLeaderboard={data.survivalLeaderboard}
            initialClashLeaderboard={data.clashLeaderboard}
            initialMvpLeaderboard={data.mvpLeaderboard}
        />
    )
}
