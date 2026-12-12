'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const CHANNEL_NAME = 'itec-esports-realtime'
const DIRTY_PREFIX = 'esports:dirty:'

export function notifyRealtimeUpdate(topic: string) {
    if (typeof window === 'undefined') return
    try {
        window.sessionStorage.setItem(`${DIRTY_PREFIX}${topic}`, String(Date.now()))
    } catch {
        // Bỏ qua nếu sessionStorage bị chặn
    }
    try {
        const channel = new BroadcastChannel(CHANNEL_NAME)
        channel.postMessage({ topic, ts: Date.now() })
        channel.close()
    } catch {
        // BroadcastChannel không khả dụng ở một số môi trường cũ
    }
}

export function useRealtimeSync(
    onRefresh: () => Promise<void> | void,
    topic: string,
    intervalMs = 10000
) {
    const [lastSyncedAt, setLastSyncedAt] = useState<number>(() => Date.now())
    const refreshRef = useRef(onRefresh)

    useEffect(() => {
        refreshRef.current = onRefresh
    }, [onRefresh])

    const triggerRefresh = useCallback(async () => {
        await refreshRef.current()
        setLastSyncedAt(Date.now())
    }, [])

    useEffect(() => {
        let initialSyncTimer: ReturnType<typeof setTimeout> | null = null
        // Nếu có thay đổi dữ liệu vừa xảy ra trước khi quay lại (Router Cache), tự làm mới ngầm 1 lần
        try {
            const dirtyTs = Number(window.sessionStorage.getItem(`${DIRTY_PREFIX}${topic}`) || 0)
            if (dirtyTs > 0 && Date.now() - dirtyTs < 35_000) {
                window.sessionStorage.removeItem(`${DIRTY_PREFIX}${topic}`)
                initialSyncTimer = setTimeout(() => {
                    void triggerRefresh()
                }, 0)
            }
        } catch {
            // Bỏ qua lỗi sessionStorage
        }

        const timer = setInterval(() => {
            if (document.visibilityState === 'visible') {
                void triggerRefresh()
            }
        }, intervalMs)

        const onVisibility = () => {
            if (document.visibilityState === 'visible') {
                void triggerRefresh()
            }
        }
        document.addEventListener('visibilitychange', onVisibility)

        let channel: BroadcastChannel | null = null
        try {
            channel = new BroadcastChannel(CHANNEL_NAME)
            channel.onmessage = (event) => {
                if (event.data?.topic === topic || event.data?.topic === 'all') {
                    void triggerRefresh()
                }
            }
        } catch {
            channel = null
        }

        return () => {
            if (initialSyncTimer) clearTimeout(initialSyncTimer)
            clearInterval(timer)
            document.removeEventListener('visibilitychange', onVisibility)
            channel?.close()
        }
    }, [intervalMs, topic, triggerRefresh])

    return { lastSyncedAt, triggerRefresh }
}
