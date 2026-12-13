import { GAME_LOGO_LOOKUP, MAP_IMAGE_LOOKUP } from './constants'
import { calculateSurvivalTeam } from './scoring'
import { getMatchDisplayName } from './match-utils'
import type {
    ClashLeaderboardRow,
    MatchDTO,
    MvpLeaderboardRow,
    SurvivalLeaderboardRow,
    TournamentDTO,
} from './types'

const DISPLAY_FONT = "'Rajdhani', 'Inter', system-ui, sans-serif"
const BODY_FONT = "'Inter', system-ui, sans-serif"

function loadImageSafe(src?: string): Promise<HTMLImageElement | null> {
    if (!src || typeof window === 'undefined') return Promise.resolve(null)
    return new Promise((resolve) => {
        const img = new window.Image()
        img.crossOrigin = 'anonymous'
        const timer = window.setTimeout(() => resolve(null), 1800)
        img.onload = () => {
            window.clearTimeout(timer)
            resolve(img)
        }
        img.onerror = () => {
            window.clearTimeout(timer)
            resolve(null)
        }
        img.src = src
    })
}

function roundRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
) {
    const radius = Math.min(r, w / 2, h / 2)
    ctx.beginPath()
    ctx.moveTo(x + radius, y)
    ctx.lineTo(x + w - radius, y)
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
    ctx.lineTo(x + w, y + h - radius)
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
    ctx.lineTo(x + radius, y + h)
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
    ctx.lineTo(x, y + radius)
    ctx.quadraticCurveTo(x, y, x + radius, y)
    ctx.closePath()
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
    if (ctx.measureText(text).width <= maxWidth) return text
    let trimmed = text
    while (trimmed.length > 1 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
        trimmed = trimmed.slice(0, -1)
    }
    return `${trimmed}...`
}

function slugifyFilePart(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase()
}

function triggerCanvasDownload(canvas: HTMLCanvasElement, filename: string): Promise<boolean> {
    return new Promise((resolve) => {
        canvas.toBlob((blob) => {
            if (!blob) {
                resolve(false)
                return
            }
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = filename
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            window.setTimeout(() => URL.revokeObjectURL(url), 1000)
            resolve(true)
        }, 'image/png')
    })
}

function drawArenaBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    bgImage?: HTMLImageElement | null
) {
    const bgGrad = ctx.createLinearGradient(0, 0, w, h)
    bgGrad.addColorStop(0, '#160E2E')
    bgGrad.addColorStop(0.48, '#240B1A')
    bgGrad.addColorStop(1, '#090712')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, w, h)

    if (bgImage) {
        ctx.save()
        ctx.globalAlpha = 0.14
        const scale = Math.max(w / bgImage.width, h / bgImage.height)
        const dw = bgImage.width * scale
        const dh = bgImage.height * scale
        ctx.drawImage(bgImage, (w - dw) / 2, (h - dh) / 2, dw, dh)
        ctx.restore()
    }

    // Subtle radial spotlights
    const redGlow = ctx.createRadialGradient(w * 0.18, h * 0.14, 10, w * 0.18, h * 0.14, w * 0.55)
    redGlow.addColorStop(0, 'rgba(239, 68, 68, 0.24)')
    redGlow.addColorStop(1, 'transparent')
    ctx.fillStyle = redGlow
    ctx.fillRect(0, 0, w, h)

    const amberGlow = ctx.createRadialGradient(w * 0.84, h * 0.82, 10, w * 0.84, h * 0.82, w * 0.5)
    amberGlow.addColorStop(0, 'rgba(251, 191, 36, 0.16)')
    amberGlow.addColorStop(1, 'transparent')
    ctx.fillStyle = amberGlow
    ctx.fillRect(0, 0, w, h)

    // Diagonal esports slash accents
    ctx.save()
    ctx.globalAlpha = 0.08
    ctx.fillStyle = '#EF4444'
    for (let i = -2; i < 6; i++) {
        ctx.beginPath()
        const bx = i * 320
        ctx.moveTo(bx, 0)
        ctx.lineTo(bx + 70, 0)
        ctx.lineTo(bx - 180, h)
        ctx.lineTo(bx - 250, h)
        ctx.closePath()
        ctx.fill()
    }
    ctx.restore()
}

function drawCircularLogo(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement | null,
    x: number,
    y: number,
    size: number,
    borderColor = '#EF4444'
) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2)
    ctx.fillStyle = '#120C14'
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.strokeStyle = borderColor
    ctx.stroke()
    ctx.clip()
    if (img) {
        ctx.drawImage(img, x, y, size, size)
    }
    ctx.restore()
}

/** Xuất ảnh PNG Bảng xếp hạng tổng hoặc MVP theo bố cục poster mẫu 1. */
export async function downloadTotalLeaderboardPoster(params: {
    tournament: TournamentDTO
    tab: 'overall' | 'mvp'
    survivalRows: SurvivalLeaderboardRow[]
    clashRows: ClashLeaderboardRow[]
    mvpRows: MvpLeaderboardRow[]
}): Promise<boolean> {
    const { tournament, tab, survivalRows, clashRows, mvpRows } = params
    if (typeof document === 'undefined') return false
    if (document.fonts?.ready) {
        await document.fonts.ready
    }

    const gameLogoSrc = GAME_LOGO_LOOKUP[tournament.game] || '/icons/free-fire-logo.jpg'
    const [clubLogo, gameLogo] = await Promise.all([
        loadImageSafe('/images/logo-itec.png'),
        loadImageSafe(gameLogoSrc),
    ])

    const isMvp = tab === 'mvp'
    const isSurvival = tournament.mode === 'survival'

    const totalCount = isMvp
        ? mvpRows.length
        : isSurvival
          ? survivalRows.length
          : clashRows.length

    if (totalCount === 0) return false

    const useTwoColumns = totalCount > 6
    const rowsCap = useTwoColumns ? 14 : 6
    const visibleCount = Math.min(totalCount, rowsCap)
    const rowsPerCol = useTwoColumns ? Math.ceil(visibleCount / 2) : visibleCount

    const W = 1200
    const rowH = 56
    const tableTop = 535
    const tableHeight = 46 + rowsPerCol * rowH
    const H = Math.max(1080, tableTop + tableHeight + 170)

    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return false

    drawArenaBackdrop(ctx, W, H)

    // Top branding bar
    drawCircularLogo(ctx, clubLogo, 54, 42, 54, '#EF4444')
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `700 26px ${DISPLAY_FONT}`
    ctx.fillText('ITEC ESPORTS CLB', 122, 68)
    ctx.fillStyle = '#FCA5A5'
    ctx.font = `600 14px ${BODY_FONT}`
    ctx.fillText('SỰ KIỆN & GIẢI ĐẤU CHÍNH THỨC', 122, 90)

    drawCircularLogo(ctx, gameLogo, W - 108, 42, 54, '#FBBF24')
    ctx.textAlign = 'right'
    ctx.fillStyle = '#FDE68A'
    ctx.font = `700 22px ${DISPLAY_FONT}`
    ctx.fillText(tournament.game.toUpperCase(), W - 122, 68)
    ctx.fillStyle = '#D4D4D8'
    ctx.font = `600 14px ${BODY_FONT}`
    ctx.fillText(
        `${isSurvival ? 'SINH TỒN' : 'TỬ CHIẾN'} • ${tournament.format.toUpperCase()}`,
        W - 122,
        90
    )

    // Main title
    ctx.textAlign = 'center'
    const titleText = isMvp ? 'BẢNG XẾP HẠNG MVP' : 'BẢNG XẾP HẠNG TỔNG'
    const titleGrad = ctx.createLinearGradient(0, 125, 0, 205)
    titleGrad.addColorStop(0, '#FFFFFF')
    titleGrad.addColorStop(0.55, '#FDE68A')
    titleGrad.addColorStop(1, '#F97316')
    ctx.fillStyle = titleGrad
    ctx.font = `700 84px ${DISPLAY_FONT}`
    ctx.fillText(titleText, W / 2, 194)

    // Tournament ribbon
    roundRectPath(ctx, 210, 218, W - 420, 44, 8)
    const ribbonGrad = ctx.createLinearGradient(210, 218, W - 210, 262)
    ribbonGrad.addColorStop(0, '#DC2626')
    ribbonGrad.addColorStop(0.5, '#B91C1C')
    ribbonGrad.addColorStop(1, '#EA580C')
    ctx.fillStyle = ribbonGrad
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `700 23px ${DISPLAY_FONT}`
    ctx.fillText(fitText(ctx, tournament.title.toUpperCase(), W - 460), W / 2, 248)

    // Top #1 Spotlight Banner (gold/amber card inspired by Ảnh 1)
    const spotX = 54
    const spotY = 290
    const spotW = W - 108
    const spotH = 198
    roundRectPath(ctx, spotX, spotY, spotW, spotH, 16)
    const spotGrad = ctx.createLinearGradient(spotX, spotY, spotX + spotW, spotY + spotH)
    spotGrad.addColorStop(0, '#FBBF24')
    spotGrad.addColorStop(0.55, '#F59E0B')
    spotGrad.addColorStop(1, '#EA580C')
    ctx.fillStyle = spotGrad
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = '#FEF08A'
    ctx.stroke()

    // Ribbon badge inside spotlight
    roundRectPath(ctx, spotX + 26, spotY + 22, 210, 34, 6)
    ctx.fillStyle = '#180B18'
    ctx.fill()
    ctx.textAlign = 'center'
    ctx.fillStyle = '#FBBF24'
    ctx.font = `700 18px ${DISPLAY_FONT}`
    const badgeLabel = isMvp
        ? '⚡ TOP 1 MVP'
        : tournament.status === 'completed'
          ? '🏆 VÔ ĐỊCH'
          : '🔥 TOP 1 DẪN ĐẦU'
    ctx.fillText(badgeLabel, spotX + 131, spotY + 45)

    // Spotlight primary identity + 3 stat blocks
    let topName = '—'
    let topSub = ''
    let statBlocks: Array<{ label: string; value: string }> = []

    if (isMvp && mvpRows[0]) {
        const mvp = mvpRows[0]
        topName = mvp.playerName
        topSub = `ĐỘI TUYỂN: ${mvp.teamName || '—'}`
        statBlocks = [
            { label: 'SỐ TRẬN', value: String(mvp.matchesPlayed) },
            { label: 'TB KILL/TRẬN', value: String(mvp.avgKills) },
            { label: 'TỔNG KILL', value: String(mvp.totalKills) },
        ]
    } else if (isSurvival && survivalRows[0]) {
        const top = survivalRows[0]
        topName = top.teamName
        const roster = tournament.roster.find(
            (r) => r.teamName.toLowerCase() === top.teamName.toLowerCase()
        )
        topSub = roster?.members?.length
            ? `THÀNH VIÊN: ${roster.members.join(' • ')}`
            : `ĐIỂM HẠNG: ${top.totalPlacementPoints} • SỐ TRẬN: ${top.matchesPlayed}`
        statBlocks = [
            { label: 'ELIMS', value: String(top.totalKills) },
            { label: 'BOOYAH!', value: String(top.booyahs) },
            { label: 'ĐIỂM TỔNG', value: String(top.totalPoints) },
        ]
    } else if (!isSurvival && clashRows[0]) {
        const top = clashRows[0]
        topName = top.teamName
        topSub = `THẮNG ${top.wins} • THUA ${top.losses} • VÁN ${top.roundsWon}-${top.roundsLost}`
        statBlocks = [
            { label: 'TRẬN THẮNG', value: String(top.wins) },
            { label: 'HIỆU SỐ', value: top.roundDiff > 0 ? `+${top.roundDiff}` : String(top.roundDiff) },
            { label: 'ĐIỂM TỔNG', value: String(top.points) },
        ]
    }

    ctx.textAlign = 'left'
    ctx.fillStyle = '#12080E'
    ctx.font = `700 54px ${DISPLAY_FONT}`
    ctx.fillText(fitText(ctx, topName.toUpperCase(), 500), spotX + 28, spotY + 118)
    ctx.fillStyle = '#271212'
    ctx.font = `600 17px ${BODY_FONT}`
    ctx.fillText(fitText(ctx, topSub, 520), spotX + 28, spotY + 158)

    // 3 spotlight stat cards on right
    const statStartX = spotX + spotW - 470
    statBlocks.forEach((st, idx) => {
        const bx = statStartX + idx * 150
        roundRectPath(ctx, bx, spotY + 34, 138, 130, 12)
        ctx.fillStyle = 'rgba(18, 9, 16, 0.90)'
        ctx.fill()
        ctx.textAlign = 'center'
        ctx.fillStyle = idx === 2 ? '#FBBF24' : '#FCA5A5'
        ctx.font = `700 15px ${DISPLAY_FONT}`
        ctx.fillText(st.label, bx + 69, spotY + 64)
        ctx.fillStyle = '#FFFFFF'
        ctx.font = `700 52px ${DISPLAY_FONT}`
        ctx.fillText(st.value, bx + 69, spotY + 132)
    })

    // Helper to draw a table block (single or split column)
    const drawStandingsBlock = (
        startIndex: number,
        endIndex: number,
        boxX: number,
        boxW: number
    ) => {
        const headerH = 44
        roundRectPath(ctx, boxX, tableTop, boxW, headerH, 8)
        ctx.fillStyle = 'rgba(13, 10, 28, 0.96)'
        ctx.fill()

        const colDefs = isMvp
            ? [
                  { label: 'HẠNG', x: boxX + 36, align: 'center' as const },
                  { label: 'TUYỂN THỦ', x: boxX + 82, align: 'left' as const },
                  { label: 'TRẬN', x: boxX + boxW - 185, align: 'center' as const },
                  { label: 'TB', x: boxX + boxW - 115, align: 'center' as const },
                  { label: 'KILL', x: boxX + boxW - 42, align: 'center' as const },
              ]
            : isSurvival
              ? [
                    { label: 'HẠNG', x: boxX + 32, align: 'center' as const },
                    { label: 'ĐỘI TUYỂN', x: boxX + 74, align: 'left' as const },
                    { label: 'TRẬN', x: boxX + boxW - 224, align: 'center' as const },
                    { label: 'HẠNG', x: boxX + boxW - 168, align: 'center' as const },
                    { label: 'ELIMS', x: boxX + boxW - 110, align: 'center' as const },
                    { label: 'TỔNG', x: boxX + boxW - 40, align: 'center' as const },
                ]
              : [
                    { label: 'HẠNG', x: boxX + 34, align: 'center' as const },
                    { label: 'ĐỘI TUYỂN', x: boxX + 78, align: 'left' as const },
                    { label: 'TRẬN', x: boxX + boxW - 210, align: 'center' as const },
                    { label: 'THẮNG', x: boxX + boxW - 150, align: 'center' as const },
                    { label: 'HIỆU SỐ', x: boxX + boxW - 94, align: 'center' as const },
                    { label: 'ĐIỂM', x: boxX + boxW - 38, align: 'center' as const },
                ]

        ctx.fillStyle = '#E4E4E7'
        ctx.font = `700 15px ${DISPLAY_FONT}`
        colDefs.forEach((col) => {
            ctx.textAlign = col.align
            ctx.fillText(col.label, col.x, tableTop + 28)
        })

        for (let i = startIndex; i < endIndex; i++) {
            const localIdx = i - startIndex
            const ry = tableTop + headerH + 6 + localIdx * rowH
            const isTop1 = i === 0

            roundRectPath(ctx, boxX, ry, boxW, rowH - 6, 7)
            if (isTop1) {
                const topRowGrad = ctx.createLinearGradient(boxX, ry, boxX + boxW, ry)
                topRowGrad.addColorStop(0, '#DC2626')
                topRowGrad.addColorStop(1, '#BE185D')
                ctx.fillStyle = topRowGrad
            } else {
                ctx.fillStyle = localIdx % 2 === 0 ? 'rgba(26, 17, 50, 0.90)' : 'rgba(18, 12, 36, 0.92)'
            }
            ctx.fill()
            ctx.lineWidth = 1
            ctx.strokeStyle = isTop1 ? '#FBBF24' : 'rgba(255,255,255,0.08)'
            ctx.stroke()

            ctx.textAlign = 'center'
            ctx.fillStyle = isTop1 ? '#FEF08A' : '#A1A1AA'
            ctx.font = `700 22px ${DISPLAY_FONT}`
            ctx.fillText(`${i + 1}`, colDefs[0].x, ry + 34)

            if (isMvp) {
                const r = mvpRows[i]
                ctx.textAlign = 'left'
                ctx.fillStyle = '#FFFFFF'
                ctx.font = `700 21px ${DISPLAY_FONT}`
                const label = r.teamName ? `${r.playerName} (${r.teamName})` : r.playerName
                ctx.fillText(fitText(ctx, label, boxW - 290), colDefs[1].x, ry + 34)

                ctx.textAlign = 'center'
                ctx.fillStyle = '#E4E4E7'
                ctx.font = `600 19px ${DISPLAY_FONT}`
                ctx.fillText(String(r.matchesPlayed), colDefs[2].x, ry + 34)
                ctx.fillText(String(r.avgKills), colDefs[3].x, ry + 34)
                ctx.fillStyle = isTop1 ? '#FEF08A' : '#FBBF24'
                ctx.font = `700 23px ${DISPLAY_FONT}`
                ctx.fillText(String(r.totalKills), colDefs[4].x, ry + 35)
            } else if (isSurvival) {
                const r = survivalRows[i]
                ctx.textAlign = 'left'
                ctx.fillStyle = '#FFFFFF'
                ctx.font = `700 21px ${DISPLAY_FONT}`
                ctx.fillText(
                    fitText(ctx, isTop1 ? `${r.teamName} 👑` : r.teamName, boxW - 315),
                    colDefs[1].x,
                    ry + 34
                )

                ctx.textAlign = 'center'
                ctx.fillStyle = '#E4E4E7'
                ctx.font = `600 19px ${DISPLAY_FONT}`
                ctx.fillText(String(r.matchesPlayed), colDefs[2].x, ry + 34)
                ctx.fillText(String(r.totalPlacementPoints), colDefs[3].x, ry + 34)
                ctx.fillText(String(r.totalKills), colDefs[4].x, ry + 34)
                ctx.fillStyle = isTop1 ? '#FEF08A' : '#FBBF24'
                ctx.font = `700 24px ${DISPLAY_FONT}`
                ctx.fillText(String(r.totalPoints), colDefs[5].x, ry + 35)
            } else {
                const r = clashRows[i]
                ctx.textAlign = 'left'
                ctx.fillStyle = '#FFFFFF'
                ctx.font = `700 21px ${DISPLAY_FONT}`
                ctx.fillText(
                    fitText(ctx, isTop1 ? `${r.teamName} 👑` : r.teamName, boxW - 315),
                    colDefs[1].x,
                    ry + 34
                )

                ctx.textAlign = 'center'
                ctx.fillStyle = '#E4E4E7'
                ctx.font = `600 19px ${DISPLAY_FONT}`
                ctx.fillText(String(r.matchesPlayed), colDefs[2].x, ry + 34)
                ctx.fillText(String(r.wins), colDefs[3].x, ry + 34)
                ctx.fillText(r.roundDiff > 0 ? `+${r.roundDiff}` : String(r.roundDiff), colDefs[4].x, ry + 34)
                ctx.fillStyle = isTop1 ? '#FEF08A' : '#FBBF24'
                ctx.font = `700 24px ${DISPLAY_FONT}`
                ctx.fillText(String(r.points), colDefs[5].x, ry + 35)
            }
        }
    }

    if (useTwoColumns) {
        const colW = (W - 108 - 24) / 2
        drawStandingsBlock(0, rowsPerCol, 54, colW)
        drawStandingsBlock(rowsPerCol, visibleCount, 54 + colW + 24, colW)
    } else {
        drawStandingsBlock(0, visibleCount, 54, W - 108)
    }

    // Bottom footer bar
    const footerY = H - 96
    roundRectPath(ctx, 54, footerY, W - 108, 56, 10)
    ctx.fillStyle = 'rgba(13, 8, 18, 0.92)'
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)'
    ctx.stroke()

    const nowText = new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Ho_Chi_Minh',
    }).format(new Date())

    ctx.textAlign = 'left'
    ctx.fillStyle = '#FBBF24'
    ctx.font = `700 20px ${DISPLAY_FONT}`
    ctx.fillText(`ITEC ESPORTS • ${fitText(ctx, tournament.title.toUpperCase(), 560)}`, 78, footerY + 35)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#D4D4D8'
    ctx.font = `600 16px ${BODY_FONT}`
    ctx.fillText(`CẬP NHẬT: ${nowText}`, W - 78, footerY + 34)

    const suffix = isMvp ? 'mvp' : 'tong'
    const fileSlug = slugifyFilePart(tournament.title) || 'giai-dau'
    return triggerCanvasDownload(canvas, `bxh-${suffix}-${fileSlug}.png`)
}

/** Xuất ảnh PNG Bảng xếp hạng trận theo bố cục ngang 16:9 mẫu 2. */
export async function downloadMatchLeaderboardPoster(params: {
    tournament: TournamentDTO
    match: MatchDTO
}): Promise<boolean> {
    const { tournament, match } = params
    if (typeof document === 'undefined') return false
    if (document.fonts?.ready) {
        await document.fonts.ready
    }

    const mapImgSrc = MAP_IMAGE_LOOKUP[match.map] || '/images/maps/dao-quan-su.jpg'
    const [clubLogo, mapImg] = await Promise.all([
        loadImageSafe('/images/logo-itec.png'),
        loadImageSafe(mapImgSrc),
    ])

    const W = 1280
    const H = 720
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return false

    drawArenaBackdrop(ctx, W, H, mapImg)

    // Top-left branding
    drawCircularLogo(ctx, clubLogo, 44, 28, 48, '#FBBF24')
    ctx.textAlign = 'left'
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `700 20px ${DISPLAY_FONT}`
    ctx.fillText('ITEC ESPORTS', 102, 51)
    ctx.fillStyle = '#FCA5A5'
    ctx.font = `600 12px ${BODY_FONT}`
    ctx.fillText(fitText(ctx, tournament.game.toUpperCase(), 220), 102, 69)

    // Center bold title (Ảnh 2: GAME STANDINGS style)
    ctx.textAlign = 'center'
    const headlineGrad = ctx.createLinearGradient(0, 26, 0, 86)
    headlineGrad.addColorStop(0, '#FEF08A')
    headlineGrad.addColorStop(1, '#F59E0B')
    ctx.fillStyle = headlineGrad
    ctx.font = `700 54px ${DISPLAY_FONT}`
    ctx.fillText(
        fitText(ctx, `BẢNG XẾP HẠNG ${getMatchDisplayName(match).toUpperCase()}`, W - 120),
        W / 2,
        74
    )

    // Sub-ribbon
    roundRectPath(ctx, W / 2 - 250, 86, 500, 30, 6)
    const subGrad = ctx.createLinearGradient(W / 2 - 250, 86, W / 2 + 250, 116)
    subGrad.addColorStop(0, '#DC2626')
    subGrad.addColorStop(1, '#EA580C')
    ctx.fillStyle = subGrad
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `700 16px ${DISPLAY_FONT}`
    ctx.fillText(
        fitText(ctx, `${tournament.title.toUpperCase()}  •  MAP: ${match.map.toUpperCase()}`, 480),
        W / 2,
        106
    )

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

    const top1 = rankedTeams[0]
    const others = rankedTeams.slice(1, 12)

    // Left BOOYAH! / 1ST Spotlight Card
    const cardX = 44
    const cardY = 148
    const cardW = 374
    const cardH = 528

    roundRectPath(ctx, cardX, cardY, cardW, cardH, 16)
    const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH)
    cardGrad.addColorStop(0, '#2B1648')
    cardGrad.addColorStop(0.55, '#3D1022')
    cardGrad.addColorStop(1, '#1A0B18')
    ctx.fillStyle = cardGrad
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = '#FBBF24'
    ctx.stroke()

    // BOOYAH! header banner
    roundRectPath(ctx, cardX + 24, cardY + 22, cardW - 48, 54, 10)
    ctx.fillStyle = '#FBBF24'
    ctx.fill()
    ctx.textAlign = 'center'
    ctx.fillStyle = '#12080E'
    ctx.font = `700 34px ${DISPLAY_FONT}`
    ctx.fillText(top1?.placement === 1 ? '🏆 BOOYAH! • #1' : '🔥 HẠNG 1 TRẬN', cardX + cardW / 2, cardY + 60)

    if (top1) {
        ctx.fillStyle = '#FFFFFF'
        ctx.font = `700 38px ${DISPLAY_FONT}`
        ctx.fillText(fitText(ctx, top1.teamName.toUpperCase(), cardW - 40), cardX + cardW / 2, cardY + 136)

        ctx.fillStyle = '#FDE68A'
        ctx.font = `700 16px ${DISPLAY_FONT}`
        ctx.fillText(
            top1.placement > 0 ? `THỨ HẠNG: TOP ${top1.placement}` : 'CHƯA XẾP HẠNG',
            cardX + cardW / 2,
            cardY + 166
        )

        // Member breakdown box
        roundRectPath(ctx, cardX + 24, cardY + 190, cardW - 48, 178, 12)
        ctx.fillStyle = 'rgba(11, 8, 20, 0.72)'
        ctx.fill()
        ctx.lineWidth = 1
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'
        ctx.stroke()

        ctx.textAlign = 'left'
        ctx.fillStyle = '#A1A1AA'
        ctx.font = `700 13px ${DISPLAY_FONT}`
        ctx.fillText('TUYỂN THỦ & SỐ KILL', cardX + 42, cardY + 218)

        const members = top1.members.slice(0, 4)
        members.forEach((m, idx) => {
            const my = cardY + 250 + idx * 32
            ctx.textAlign = 'left'
            ctx.fillStyle = '#F4F4F5'
            ctx.font = `600 16px ${BODY_FONT}`
            ctx.fillText(fitText(ctx, `• ${m.name}`, 210), cardX + 42, my)

            ctx.textAlign = 'right'
            ctx.fillStyle = '#FBBF24'
            ctx.font = `700 17px ${DISPLAY_FONT}`
            ctx.fillText(`${m.kills} KILL`, cardX + cardW - 42, my)
        })

        // Bottom 3 stats matching Ảnh 2
        const stats = [
            { label: 'ELIMS', val: String(top1.totalKills), headerBg: '#38BDF8' },
            { label: 'ĐIỂM HẠNG', val: String(top1.placementPoints), headerBg: '#818CF8' },
            { label: 'TỔNG ĐIỂM', val: String(top1.totalPoints), headerBg: '#EF4444' },
        ]
        const tileW = (cardW - 48 - 16) / 3
        stats.forEach((st, idx) => {
            const tx = cardX + 24 + idx * (tileW + 8)
            const ty = cardY + 392
            roundRectPath(ctx, tx, ty, tileW, 110, 10)
            ctx.fillStyle = 'rgba(10, 7, 18, 0.92)'
            ctx.fill()

            roundRectPath(ctx, tx, ty, tileW, 28, 8)
            ctx.fillStyle = st.headerBg
            ctx.fill()

            ctx.textAlign = 'center'
            ctx.fillStyle = '#09090B'
            ctx.font = `700 13px ${DISPLAY_FONT}`
            ctx.fillText(st.label, tx + tileW / 2, ty + 19)

            ctx.fillStyle = idx === 2 ? '#FBBF24' : '#FFFFFF'
            ctx.font = `700 42px ${DISPLAY_FONT}`
            ctx.fillText(st.val, tx + tileW / 2, ty + 84)
        })
    }

    // Right Table (2ND -> 12TH)
    const tblX = 442
    const tblY = 148
    const tblW = W - tblX - 44

    // Mini header tags matching Ảnh 2
    const colHeaderH = 34
    const drawMiniColTag = (x: number, w: number, text: string, bg: string) => {
        roundRectPath(ctx, x, tblY, w, colHeaderH - 4, 6)
        ctx.fillStyle = bg
        ctx.fill()
        ctx.textAlign = 'center'
        ctx.fillStyle = '#09090B'
        ctx.font = `700 13px ${DISPLAY_FONT}`
        ctx.fillText(text, x + w / 2, tblY + 20)
    }

    ctx.textAlign = 'left'
    ctx.fillStyle = '#E4E4E7'
    ctx.font = `700 15px ${DISPLAY_FONT}`
    ctx.fillText('HẠNG & ĐỘI TUYỂN', tblX + 18, tblY + 21)
    drawMiniColTag(tblX + tblW - 315, 92, 'ELIMS', '#38BDF8')
    drawMiniColTag(tblX + tblW - 213, 98, 'ĐIỂM HẠNG', '#818CF8')
    drawMiniColTag(tblX + tblW - 105, 98, 'TỔNG ĐIỂM', '#EF4444')

    const maxRows = Math.max(others.length, 1)
    const rowGap = 6
    const availH = 528 - colHeaderH - 8
    const rH = Math.min(44, Math.floor((availH - rowGap * (maxRows - 1)) / maxRows))

    others.forEach((team, idx) => {
        const rank = idx + 2
        const ry = tblY + colHeaderH + 8 + idx * (rH + rowGap)
        roundRectPath(ctx, tblX, ry, tblW, rH, 7)
        ctx.fillStyle = idx % 2 === 0 ? 'rgba(28, 19, 54, 0.90)' : 'rgba(19, 13, 39, 0.92)'
        ctx.fill()
        ctx.lineWidth = 1
        ctx.strokeStyle = 'rgba(255,255,255,0.08)'
        ctx.stroke()

        const rankLabel = rank === 2 ? '2ND' : rank === 3 ? '3RD' : `${rank}TH`
        ctx.textAlign = 'left'
        ctx.fillStyle = rank <= 3 ? '#FBBF24' : '#A1A1AA'
        ctx.font = `700 18px ${DISPLAY_FONT}`
        ctx.fillText(rankLabel, tblX + 18, ry + rH * 0.65)

        ctx.fillStyle = '#FFFFFF'
        ctx.font = `700 20px ${DISPLAY_FONT}`
        ctx.fillText(fitText(ctx, team.teamName.toUpperCase(), tblW - 415), tblX + 82, ry + rH * 0.65)

        ctx.textAlign = 'center'
        ctx.fillStyle = '#E4E4E7'
        ctx.font = `700 20px ${DISPLAY_FONT}`
        ctx.fillText(String(team.totalKills), tblX + tblW - 269, ry + rH * 0.65)
        ctx.fillText(String(team.placementPoints), tblX + tblW - 164, ry + rH * 0.65)

        ctx.fillStyle = '#FBBF24'
        ctx.font = `700 22px ${DISPLAY_FONT}`
        ctx.fillText(String(team.totalPoints), tblX + tblW - 56, ry + rH * 0.65)
    })

    const fileSlug = slugifyFilePart(tournament.title) || 'giai-dau'
    const matchSlug = slugifyFilePart(getMatchDisplayName(match)) || `tran-${match.matchNumber}`
    return triggerCanvasDownload(canvas, `bxh-${matchSlug}-${fileSlug}.png`)
}
