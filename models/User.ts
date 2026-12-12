import mongoose, { Schema, type Model } from 'mongoose'
import type { UserRole } from '@/lib/types'

export interface IUser {
    _id: mongoose.Types.ObjectId
    name: string
    email: string
    image?: string
    role: UserRole
    createdAt: Date
    updatedAt: Date
}

const UserSchema = new Schema<IUser>(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        image: { type: String, default: '' },
        role: {
            type: String,
            enum: ['user', 'member', 'admin'],
            default: 'user',
        },
    },
    { timestamps: true }
)

export const UserModel: Model<IUser> =
    (mongoose.models.User as Model<IUser>) || mongoose.model<IUser>('User', UserSchema)
