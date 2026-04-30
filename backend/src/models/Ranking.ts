import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IRanking extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  userName: string;
  sport: string;
  level: string;
  overallScore: number;
  videosAnalyzed: number;
  averageFeedbackScore: number;
  zone: string; // Local/Zonal/Regional/National/International
  rank: number;
  previousRank?: number;
  badges: number;
  followers: number;
  lastUpdated: Date;
}

const RankingSchema = new Schema<IRanking>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    userName: { type: String, required: true },
    sport: { type: String, required: true },
    level: { type: String },
    overallScore: { type: Number, default: 0 },
    videosAnalyzed: { type: Number, default: 0 },
    averageFeedbackScore: { type: Number, default: 0 },
    zone: {
      type: String,
      enum: ['Local', 'Zonal', 'Regional', 'National', 'International'],
      default: 'Local',
    },
    rank: { type: Number },
    previousRank: { type: Number },
    badges: { type: Number, default: 0 },
    followers: { type: Number, default: 0 },
    lastUpdated: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Index for faster queries
RankingSchema.index({ sport: 1, level: 1, zone: 1, overallScore: -1 });

export default mongoose.model<IRanking>('Ranking', RankingSchema);
