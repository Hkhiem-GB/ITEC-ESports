import mongoose, { Schema, type Model } from 'mongoose'
import type {
    ClashGame,
    FreeFireMap,
    MatchStatus,
    SurvivalMemberScore,
    SurvivalTeamScore,
    TournamentMode,
} from '@/lib/types'

export interface IMatch {
    _id: mongoose.Types.ObjectId
    tournamentId: mongoose.Types.ObjectId
    matchNumber: number
    matchName?: string
    mode: TournamentMode
    map: FreeFireMap
    status: MatchStatus
    playerCount?: number
    teams?: SurvivalTeamScore[]
    bestOf?: number
    teamA?: string
    teamB?: string
    scoreA?: number
    scoreB?: number
    membersA?: SurvivalMemberScore[]
    membersB?: SurvivalMemberScore[]
    games?: ClashGame[]
    createdAt: Date
    updatedAt: Date
}

const SurvivalMemberSchema = new Schema(
    {
        name: { type: String, required: true, trim: true },
        kills: { type: Number, default: 0, min: 0 },
    },
    { _id: false }
)

const SurvivalTeamSchema = new Schema(
    {
        teamName: { type: String, required: true, trim: true },
        placement: { type: Number, default: 0, min: 0 },
        placementPoints: { type: Number, default: 0, min: 0 },
        totalKills: { type: Number, default: 0, min: 0 },
        totalPoints: { type: Number, default: 0, min: 0 },
        members: { type: [SurvivalMemberSchema], default: [] },
    },
    { _id: false }
)

const ClashGameSchema = new Schema(
    {
        gameNumber: { type: Number, required: true, min: 1 },
        map: {
            type: String,
            enum: [
                'Đảo Quân Sự',
                'Đảo Sa Mạc',
                'Đảo Bình Minh',
                'Đảo Thế Kỷ',
                'Đảo Thiên Đường',
            ],
            required: true,
        },
        status: {
            type: String,
            enum: ['upcoming', 'ongoing', 'completed'],
            default: 'upcoming',
        },
        scoreA: { type: Number, min: 0, default: 0 },
        scoreB: { type: Number, min: 0, default: 0 },
        membersA: { type: [SurvivalMemberSchema], default: [] },
        membersB: { type: [SurvivalMemberSchema], default: [] },
    },
    { _id: false }
)

const MatchSchema = new Schema<IMatch>(
    {
        tournamentId: {
            type: Schema.Types.ObjectId,
            ref: 'Tournament',
            required: true,
            index: true,
        },
        matchNumber: { type: Number, required: true, min: 1 },
        matchName: { type: String, trim: true, default: '' },
        mode: {
            type: String,
            enum: ['survival', 'clash_squad'],
            required: true,
        },
        map: {
            type: String,
            enum: [
                'Đảo Quân Sự',
                'Đảo Sa Mạc',
                'Đảo Bình Minh',
                'Đảo Thế Kỷ',
                'Đảo Thiên Đường',
            ],
            default: 'Đảo Quân Sự',
        },
        status: {
            type: String,
            enum: ['upcoming', 'ongoing', 'completed'],
            default: 'upcoming',
        },
        // Survival
        playerCount: { type: Number, min: 1, default: 48 },
        teams: { type: [SurvivalTeamSchema], default: [] },
        // Clash Squad / Liên Quân
        bestOf: { type: Number, min: 1, default: 3 },
        teamA: { type: String, trim: true, default: '' },
        teamB: { type: String, trim: true, default: '' },
        scoreA: { type: Number, min: 0, default: 0 },
        scoreB: { type: Number, min: 0, default: 0 },
        membersA: { type: [SurvivalMemberSchema], default: [] },
        membersB: { type: [SurvivalMemberSchema], default: [] },
        games: { type: [ClashGameSchema], default: [] },
    },
    { timestamps: true }
)

const existingMatchModel = mongoose.models.Match as Model<IMatch> | undefined
if (
    existingMatchModel &&
    (!existingMatchModel.schema.path('membersA') ||
        !existingMatchModel.schema.path('membersB') ||
        !existingMatchModel.schema.path('matchName') ||
        !existingMatchModel.schema.path('games'))
) {
    mongoose.deleteModel('Match')
}

export const MatchModel: Model<IMatch> =
    (mongoose.models.Match as Model<IMatch>) || mongoose.model<IMatch>('Match', MatchSchema)
