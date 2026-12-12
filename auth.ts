import NextAuth from 'next-auth'
import Google from 'next-auth/providers/google'
import { connectDB, isDatabaseConfigured } from '@/lib/mongodb'
import { UserModel } from '@/models/User'
import type { UserRole } from '@/lib/types'

function getAdminEmails(): Set<string> {
    const raw = process.env.ADMIN_EMAILS ?? ''
    return new Set(
        raw
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean)
    )
}

export function isGoogleAuthConfigured(): boolean {
    return Boolean(
        process.env.AUTH_GOOGLE_ID?.trim() && process.env.AUTH_GOOGLE_SECRET?.trim()
    )
}

export const { handlers, auth, signIn, signOut } = NextAuth({
    trustHost: true,
    secret: process.env.AUTH_SECRET || 'itec-esports-dev-secret-please-set-auth-secret',
    session: { strategy: 'jwt' },
    providers: [
        Google({
            clientId: process.env.AUTH_GOOGLE_ID ?? '',
            clientSecret: process.env.AUTH_GOOGLE_SECRET ?? '',
        }),
    ],
    callbacks: {
        async signIn({ user }) {
            if (!user.email) return false
            if (!isDatabaseConfigured()) return true

            try {
                await connectDB()
                const email = user.email.toLowerCase().trim()
                const adminEmails = getAdminEmails()
                const isBootstrapAdmin = adminEmails.has(email)

                const existing = await UserModel.findOne({ email })
                if (!existing) {
                    await UserModel.create({
                        name: user.name || email.split('@')[0],
                        email,
                        image: user.image || '',
                        role: isBootstrapAdmin ? 'admin' : 'user',
                    })
                } else {
                    existing.name = user.name || existing.name
                    existing.image = user.image || existing.image
                    if (isBootstrapAdmin && existing.role !== 'admin') {
                        existing.role = 'admin'
                    }
                    await existing.save()
                }
            } catch (error) {
                console.error('[auth signIn error]', error)
            }
            return true
        },

        async jwt({ token, user, trigger }) {
            const email = (user?.email || token.email)?.toLowerCase().trim()
            const lastSynced = typeof token.roleSyncedAt === 'number' ? token.roleSyncedAt : 0
            const shouldSyncDb =
                Boolean(user) ||
                trigger === 'update' ||
                !token.role ||
                Date.now() - lastSynced > 60_000

            if (email && isDatabaseConfigured() && shouldSyncDb) {
                try {
                    await connectDB()
                    const dbUser = await UserModel.findOne({ email })
                        .select('_id role')
                        .lean()
                    if (dbUser) {
                        token.userId = dbUser._id.toString()
                        token.role = dbUser.role
                        token.roleSyncedAt = Date.now()
                    }
                } catch (error) {
                    console.error('[auth jwt error]', error)
                }
            }
            if (!token.role) {
                token.role = 'user'
            }
            return token
        },

        async session({ session, token }) {
            if (session.user) {
                session.user.id = (token.userId as string) || ''
                session.user.role = (token.role as UserRole) || 'user'
            }
            return session
        },
    },
})
