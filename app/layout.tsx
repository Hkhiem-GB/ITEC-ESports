import type { Metadata } from 'next'
import { Rajdhani, Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/layout/ThemeProvider'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { isGoogleAuthConfigured } from '@/auth'

const rajdhani = Rajdhani({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700'],
    variable: '--font-rajdhani',
    display: 'swap',
})

const inter = Inter({
    subsets: ['latin'],
    weight: ['300', '400', '500', '600'],
    variable: '--font-inter',
    display: 'swap',
})

export const metadata: Metadata = {
    metadataBase: new URL('https://itec-esports.vercel.app'),
    title: {
        default: 'ITEC ESports — Sự Kiện & Giải Đấu Thể Thao Điện Tử',
        template: '%s | ITEC ESports',
    },
    description:
        'Cổng thông tin sự kiện, giải đấu và bảng xếp hạng trực tuyến của Câu lạc bộ Thể Thao Điện Tử ITEC.',
    keywords: ['esports', 'giải đấu', 'sự kiện', 'Free Fire', 'Liên Quân Mobile', 'ITEC ESports'],
    openGraph: {
        title: 'ITEC ESports — Sự Kiện & Giải Đấu',
        description: 'Theo dõi giải đấu, tỷ số trực tiếp và bảng xếp hạng thời gian thực.',
        url: 'https://itec-esports.vercel.app',
        siteName: 'ITEC ESports',
        type: 'website',
        locale: 'vi_VN',
    },
}

export default function RootLayout({
    children,
}: Readonly<{ children: React.ReactNode }>) {
    const googleEnabled = isGoogleAuthConfigured()

    return (
        <html
            lang="vi"
            suppressHydrationWarning
            className={`${rajdhani.variable} ${inter.variable}`}
        >
            <body className="antialiased">
                <ThemeProvider>
                    <Header googleEnabled={googleEnabled} />
                    <main className="min-h-screen">{children}</main>
                    <Footer />
                </ThemeProvider>
            </body>
        </html>
    )
}
