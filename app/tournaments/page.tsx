import TournamentsBrowser from '@/components/tournaments/TournamentsBrowser'
import { getAllTournamentsData } from '@/lib/tournament-queries'

export const dynamic = 'force-dynamic'

export const metadata = {
    title: 'Giải đấu',
}

export default async function TournamentsPage() {
    const { tournaments, dbConfigured } = await getAllTournamentsData()

    return (
        <div className="pt-8 min-h-screen" style={{ background: 'var(--tournaments-bg)' }}>
            <TournamentsBrowser
                initialTournaments={tournaments}
                dbConfigured={dbConfigured}
                mode="page"
            />
        </div>
    )
}
