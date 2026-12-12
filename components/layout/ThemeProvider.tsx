'use client'

import { SessionProvider } from 'next-auth/react'
import { ThemeProvider as NextThemesProvider } from 'next-themes'
import { ToastProvider } from '@/components/ui/ToastProvider'
import type { ReactNode } from 'react'

export function ThemeProvider({ children }: { children: ReactNode }) {
    return (
        <SessionProvider refetchOnWindowFocus={false} refetchWhenOffline={false}>
            <NextThemesProvider
                attribute="class"
                defaultTheme="dark"
                enableSystem={false}
                disableTransitionOnChange={false}
            >
                <ToastProvider>{children}</ToastProvider>
            </NextThemesProvider>
        </SessionProvider>
    )
}
