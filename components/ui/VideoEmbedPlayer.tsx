'use client'

import { useState } from 'react'
import { parseVideoSource } from '@/lib/video'

interface VideoEmbedPlayerProps {
    url: string
    title: string
    compact?: boolean
}

/**
 * Renders either an interactive YouTube iframe (watch, youtu.be, /live/, /shorts/, /embed/)
 * or an HTML5 <video> player with graceful error fallback.
 */
export default function VideoEmbedPlayer({
    url,
    title,
    compact = false,
}: VideoEmbedPlayerProps) {
    const source = parseVideoSource(url)
    const [failedSrc, setFailedSrc] = useState<string | null>(null)

    if (!source) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center text-center px-4">
                <div className={compact ? 'text-2xl mb-1' : 'text-3xl mb-2'}>⚠️</div>
                <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                    Đường dẫn video không hợp lệ. Vui lòng dùng link YouTube hoặc URL file MP4/WebM.
                </p>
            </div>
        )
    }

    if (source.kind === 'youtube') {
        return (
            <iframe
                key={source.embedUrl}
                src={source.embedUrl}
                title={title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
            />
        )
    }

    const hasError = failedSrc === source.src
    if (hasError) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center text-center px-4 gap-2">
                <div className={compact ? 'text-2xl' : 'text-3xl'}>🎬</div>
                <p className="text-xs sm:text-sm max-w-md" style={{ color: 'var(--text-muted)' }}>
                    Không phát được video trực tiếp từ đường dẫn này. Nếu đây là link livestream/trang web ngoài, hãy mở trực tiếp hoặc dùng link YouTube.
                </p>
                <a
                    href={source.originalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-display font-bold uppercase transition-opacity hover:opacity-90"
                    style={{
                        backgroundColor: 'var(--red-glow)',
                        border: '1px solid var(--red)',
                        color: 'var(--red)',
                    }}
                >
                    Mở link video gốc ↗
                </a>
            </div>
        )
    }

    return (
        <video
            key={source.src}
            src={source.src}
            controls
            playsInline
            preload="metadata"
            onError={() => setFailedSrc(source.src)}
            className="w-full h-full object-cover"
        />
    )
}
