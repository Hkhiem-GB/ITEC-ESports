import type {
    FreeFireMap,
    GameName,
    MatchStatus,
    NavLink,
    TournamentMode,
    TournamentStatus,
    UserRole,
} from './types'

export const CLUB_INFO = {
    name: 'ITEC ESports',
    subName: 'Sự Kiện & Giải Đấu',
    fullName: 'Câu Lạc Bộ Thể Thao Điện Tử ITEC',
    email: 'bcn.esc.ictu@gmail.com',
    address: 'Trường Đại học Công nghệ Thông tin và Truyền thông Thái Nguyên',
} as const

export const NAV_LINKS: NavLink[] = [
    { label: 'Trang chủ', href: '/' },
    // Tạm ẩn mục Giới thiệu
    // { label: 'Giới thiệu', href: '/#about' },
    { label: 'Giải đấu', href: '/tournaments' },
    { label: 'Liên hệ', href: '/#contact' },
]

export const GAME_OPTIONS: Array<{
    value: GameName
    label: string
    ready: boolean
    note?: string
    logo: string
    defaultTheme: string
    defaultBanner: string
}> = [
    {
        value: 'Garena Free Fire VN',
        label: 'Garena Free Fire',
        ready: true,
        logo: '/icons/free-fire-logo.jpg',
        defaultTheme: '/images/tournaments/ff-theme.svg',
        defaultBanner: '/images/tournaments/ff-banner.svg',
    },
    {
        value: 'Liên Quân Mobile',
        label: 'Liên Quân Mobile',
        ready: false,
        note: 'Đang phát triển mở rộng — hỗ trợ cơ bản chế độ đối kháng BO',
        logo: '/icons/lien-quan-mobile-logo.jpg',
        defaultTheme: '/images/tournaments/lq-theme.svg',
        defaultBanner: '/images/tournaments/lq-banner.svg',
    },
]

export const GAME_LOGO_LOOKUP: Record<GameName, string> = GAME_OPTIONS.reduce(
    (acc, item) => {
        acc[item.value] = item.logo
        return acc
    },
    {} as Record<GameName, string>
)

export const TOURNAMENT_MODES: Array<{ value: TournamentMode; label: string; desc: string }> = [
    { value: 'survival', label: 'Sinh tồn', desc: 'Nhiều đội tranh tài trên cùng một bản đồ (12 team / trận)' },
    { value: 'clash_squad', label: 'Tử chiến', desc: 'Đối kháng trực tiếp Đội A vs Đội B theo thể thức Best of' },
]

export const TOURNAMENT_STATUS_META: Record<
    TournamentStatus,
    { label: string; badgeBg: string; badgeText: string; badgeBorder: string }
> = {
    ongoing: {
        label: 'Đang diễn ra',
        badgeBg: 'rgba(22, 163, 74, 0.92)',
        badgeText: '#FFFFFF',
        badgeBorder: '#22C55E',
    },
    upcoming: {
        label: 'Sắp diễn ra',
        badgeBg: 'rgba(234, 179, 8, 0.92)',
        badgeText: '#0A0A0A',
        badgeBorder: '#FACC15',
    },
    completed: {
        label: 'Đã xong',
        badgeBg: 'rgba(63, 63, 70, 0.92)',
        badgeText: '#FAFAFA',
        badgeBorder: '#71717A',
    },
}

export const MATCH_STATUS_META: Record<
    MatchStatus,
    { label: string; badgeBg: string; badgeText: string; badgeBorder: string }
> = {
    ongoing: {
        label: 'Đang diễn ra',
        badgeBg: 'rgba(22, 163, 74, 0.92)',
        badgeText: '#FFFFFF',
        badgeBorder: '#22C55E',
    },
    upcoming: {
        label: 'Sắp diễn ra',
        badgeBg: 'rgba(234, 179, 8, 0.92)',
        badgeText: '#0A0A0A',
        badgeBorder: '#FACC15',
    },
    completed: {
        label: 'Đã diễn ra',
        badgeBg: 'rgba(63, 63, 70, 0.92)',
        badgeText: '#FAFAFA',
        badgeBorder: '#71717A',
    },
}

export const FREE_FIRE_MAPS: Array<{
    name: FreeFireMap
    image: string
    tagline: string
}> = [
    { name: 'Đảo Quân Sự', image: '/images/maps/dao-quan-su.jpg', tagline: 'Bermuda Classic' },
    { name: 'Đảo Sa Mạc', image: '/images/maps/dao-sa-mac.jpg', tagline: 'Kalahari Desert' },
    { name: 'Đảo Bình Minh', image: '/images/maps/dao-binh-minh.jpg', tagline: 'Nexterra Future' },
    { name: 'Đảo Thế Kỷ', image: '/images/maps/dao-the-ky.jpg', tagline: 'Alpine Century' },
    { name: 'Đảo Thiên Đường', image: '/images/maps/dao-thien-duong.jpg', tagline: 'Purgatory Paradise' },
]

export const MAP_IMAGE_LOOKUP: Record<FreeFireMap, string> = FREE_FIRE_MAPS.reduce(
    (acc, item) => {
        acc[item.name] = item.image
        return acc
    },
    {} as Record<FreeFireMap, string>
)

export const BEST_OF_OPTIONS = [1, 3, 5, 7] as const

export const ROLE_LABELS: Record<UserRole, { label: string; color: string }> = {
    admin: { label: 'Admin', color: '#EF4444' },
    member: { label: 'Member', color: '#F59E0B' },
    user: { label: 'User', color: '#71717A' },
}
