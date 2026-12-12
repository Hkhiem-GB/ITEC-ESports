import mongoose, { Schema, type Model } from 'mongoose'
import type { GameName, RosterTeam, TournamentMode, TournamentStatus } from '@/lib/types'

export interface ITournament {
    _id: mongoose.Types.ObjectId
    title: string
    game: GameName
    format: string
    mode: TournamentMode
    status: TournamentStatus
    themeImage: string
    bannerImage: string
    videoUrl?: string
    description?: string
    roster: RosterTeam[]
    createdBy?: mongoose.Types.ObjectId
    createdAt: Date
    updatedAt: Date
}

const RosterTeamSchema = new Schema<RosterTeam>(
    {
        teamName: { type: String, required: true, trim: true },
        members: { type: [String], default: [] },
    },
    { _id: false }
)

const TournamentSchema = new Schema<ITournament>(
    {
        title: { type: String, required: true, trim: true },
        game: {
            type: String,
            enum: ['Garena Free Fire VN', 'Liên Quân Mobile'],
            required: true,
        },
        format: { type: String, required: true, trim: true },
        mode: {
            type: String,
            enum: ['survival', 'clash_squad'],
            required: true,
        },
        status: {
            type: String,
            enum: ['upcoming', 'ongoing', 'completed'],
            default: 'upcoming',
        },
        themeImage: { type: String, default: '/images/tournaments/ff-theme.svg' },
        bannerImage: { type: String, default: '/images/tournaments/ff-banner.svg' },
        videoUrl: { type: String, default: '' },
        description: { type: String, default: '' },
        roster: { type: [RosterTeamSchema], default: [] },
        createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    },
    { timestamps: true }
)

export const TournamentModel: Model<ITournament> =
    (mongoose.models.Tournament as Model<ITournament>) ||
    mongoose.model<ITournament>('Tournament', TournamentSchema)
