/* ══════════════════════════════════════════════════════
   types.ts — TypeScript types cho Web Sự kiện & Giải đấu
   ══════════════════════════════════════════════════════ */

export type Theme = 'light' | 'dark'

export type UserRole = 'user' | 'member' | 'admin'

export interface AppUser {
    _id: string
    name: string
    email: string
    image?: string
    role: UserRole
    createdAt?: string
}

export type GameName = 'Garena Free Fire VN' | 'Liên Quân Mobile'

export type TournamentMode = 'survival' | 'clash_squad'

export type TournamentStatus = 'upcoming' | 'ongoing' | 'completed'

export type MatchStatus = 'upcoming' | 'ongoing' | 'completed'

export type FreeFireMap =
    | 'Đảo Quân Sự'
    | 'Đảo Sa Mạc'
    | 'Đảo Bình Minh'
    | 'Đảo Thế Kỷ'
    | 'Đảo Thiên Đường'

export interface RosterTeam {
    teamName: string
    members: string[]
}

export interface TournamentDTO {
    _id: string
    title: string
    game: GameName
    format: string
    mode: TournamentMode
    status: TournamentStatus
    themeImage: string
    bannerImage: string
    videoUrl?: string
    description?: string
    roster: RosterTeam[]
    matchCount?: number
    createdAt?: string
    updatedAt?: string
}

export interface SurvivalMemberScore {
    name: string
    kills: number
}

export interface SurvivalTeamScore {
    teamName: string
    placement: number
    placementPoints: number
    totalKills: number
    totalPoints: number
    members: SurvivalMemberScore[]
}

export interface ClashGame {
    gameNumber: number
    map: FreeFireMap
    status: MatchStatus
    scoreA: number
    scoreB: number
    membersA?: SurvivalMemberScore[]
    membersB?: SurvivalMemberScore[]
}

export interface MatchDTO {
    _id: string
    tournamentId: string
    matchNumber: number
    matchName?: string
    mode: TournamentMode
    map: FreeFireMap
    status: MatchStatus
    // Survival fields
    playerCount?: number
    teams?: SurvivalTeamScore[]
    // Clash Squad / Liên Quân fields
    bestOf?: number
    teamA?: string
    teamB?: string
    scoreA?: number
    scoreB?: number
    membersA?: SurvivalMemberScore[]
    membersB?: SurvivalMemberScore[]
    games?: ClashGame[]
    createdAt?: string
    updatedAt?: string
}

export interface SurvivalLeaderboardRow {
    rank: number
    teamName: string
    matchesPlayed: number
    booyahs: number
    totalKills: number
    totalPlacementPoints: number
    totalPoints: number
}

export interface ClashLeaderboardRow {
    rank: number
    teamName: string
    matchesPlayed: number
    wins: number
    losses: number
    roundsWon: number
    roundsLost: number
    roundDiff: number
    points: number
}

export interface MvpLeaderboardRow {
    rank: number
    playerName: string
    teamName: string
    matchesPlayed: number
    totalKills: number
    avgKills: number
}

export interface NavLink {
    label: string
    href: string
}
