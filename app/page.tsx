import HeroSection from '@/components/sections/HeroSection'
// import AboutSection from '@/components/sections/AboutSection'
import TournamentsBrowser from '@/components/tournaments/TournamentsBrowser'
import { getAllTournamentsData } from '@/lib/tournament-queries'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
    const { tournaments, dbConfigured } = await getAllTournamentsData()
    const ongoingCount = tournaments.filter((t) => t.status === 'ongoing').length

    return (
        <>
            <HeroSection ongoingCount={ongoingCount} totalTournaments={tournaments.length} />
            {/* Tạm ẩn phần Giới thiệu */}
            {/* <AboutSection /> */}
            <TournamentsBrowser
                initialTournaments={tournaments}
                dbConfigured={dbConfigured}
                mode="home"
            />
        </>
    )
}
