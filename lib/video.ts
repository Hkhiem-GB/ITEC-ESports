export type ParsedVideoSource =
    | {
          kind: 'youtube'
          videoId: string
          embedUrl: string
          originalUrl: string
      }
    | {
          kind: 'video'
          src: string
          originalUrl: string
      }

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{6,20}$/

function parseStartSeconds(rawTime: string | null): number | null {
    if (!rawTime) return null
    const trimmed = rawTime.trim()
    if (/^\d+$/.test(trimmed)) {
        const secs = Number(trimmed)
        return secs > 0 ? secs : null
    }
    const match = trimmed.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i)
    if (!match) return null
    const hours = Number(match[1] || 0)
    const minutes = Number(match[2] || 0)
    const seconds = Number(match[3] || 0)
    const total = hours * 3600 + minutes * 60 + seconds
    return total > 0 ? total : null
}

function normalizeUrlInput(rawUrl: string): string {
    const trimmed = rawUrl.trim()
    if (!trimmed) return ''
    if (
        /^(?:www\.|m\.|music\.)?(?:youtube\.com|youtu\.be|youtube-nocookie\.com)\//i.test(
            trimmed
        )
    ) {
        return `https://${trimmed}`
    }
    return trimmed
}

function extractYoutubeId(parsed: URL): string | null {
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '')

    if (host === 'youtu.be') {
        const segment = parsed.pathname.split('/').filter(Boolean)[0] || ''
        return YOUTUBE_ID_REGEX.test(segment) ? segment : null
    }

    const isYoutubeHost =
        host === 'youtube.com' ||
        host === 'm.youtube.com' ||
        host === 'music.youtube.com' ||
        host === 'youtube-nocookie.com'

    if (!isYoutubeHost) return null

    const queryId = parsed.searchParams.get('v')?.trim() || ''
    if (YOUTUBE_ID_REGEX.test(queryId)) {
        return queryId
    }

    const segments = parsed.pathname.split('/').filter(Boolean)
    if (segments.length >= 2) {
        const prefix = segments[0].toLowerCase()
        if (prefix === 'live' || prefix === 'shorts' || prefix === 'embed' || prefix === 'v') {
            const candidate = segments[1]
            return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null
        }
    }

    return null
}

/**
 * Parses a tournament video/livestream URL into either a YouTube embed descriptor
 * (supporting watch, youtu.be, /live/, /shorts/, /embed/, /v/) or a direct video source.
 * Returns null when the input is empty or uses an invalid/unsafe URL.
 */
export function parseVideoSource(rawUrl: string): ParsedVideoSource | null {
    const normalized = normalizeUrlInput(rawUrl)
    if (!normalized) return null

    // Allow site-relative video paths such as /videos/intro.mp4
    if (normalized.startsWith('/') && !normalized.startsWith('//')) {
        return {
            kind: 'video',
            src: normalized,
            originalUrl: normalized,
        }
    }

    let parsed: URL
    try {
        parsed = new URL(normalized)
    } catch {
        return null
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null
    }

    const youtubeId = extractYoutubeId(parsed)
    if (youtubeId) {
        const start =
            parseStartSeconds(parsed.searchParams.get('t')) ??
            parseStartSeconds(parsed.searchParams.get('start'))
        const embedParams = new URLSearchParams()
        if (start) embedParams.set('start', String(start))
        const query = embedParams.toString()

        return {
            kind: 'youtube',
            videoId: youtubeId,
            embedUrl: `https://www.youtube.com/embed/${youtubeId}${query ? `?${query}` : ''}`,
            originalUrl: normalized,
        }
    }

    return {
        kind: 'video',
        src: parsed.toString(),
        originalUrl: parsed.toString(),
    }
}
