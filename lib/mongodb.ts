import mongoose from 'mongoose'

interface MongooseCache {
    conn: typeof mongoose | null
    promise: Promise<typeof mongoose> | null
}

declare global {
    var _mongooseCache: MongooseCache | undefined
}

const cached: MongooseCache = global._mongooseCache ?? { conn: null, promise: null }
global._mongooseCache = cached

export function isDatabaseConfigured(): boolean {
    return Boolean(process.env.MONGODB_URI?.trim())
}

export async function connectDB(): Promise<typeof mongoose> {
    const uri = process.env.MONGODB_URI?.trim()
    if (!uri) {
        throw new Error('MONGODB_URI chưa được cấu hình trong .env.local')
    }

    if (cached.conn && mongoose.connection.readyState === 1) {
        return cached.conn
    }

    if (!cached.promise) {
        cached.promise = mongoose
            .connect(uri, {
                bufferCommands: false,
                serverSelectionTimeoutMS: 5000,
                maxPoolSize: 10,
                minPoolSize: 2,
            })
            .catch((err) => {
                cached.promise = null
                throw err
            })
    }

    cached.conn = await cached.promise
    return cached.conn
}
