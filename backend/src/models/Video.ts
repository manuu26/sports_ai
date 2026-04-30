import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IVideo extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId; // Reference to User
  title: string;
  description: string;
  videoUrl: string; // Firebase Storage or similar
  thumbnail?: string;
  sport: string;
  uploadedAt: Date;
  analysisStatus: 'pending' | 'processing' | 'completed' | 'failed';
  aiAnalysis?: {
    score: number;
    feedback: string;
    techniqueFeedback: {
      posture: string;
      movement: string;
      timing: string;
      overall: string;
    };
    recommendations: string[];
    analyzedAt: Date;
  };
  views: number;
  likes: number;
  likedBy: Types.ObjectId[];
  comments: Types.ObjectId[]; // Reference to Comment
  level: string;
  isPublic: boolean;
  tags: string[];
}

const VideoSchema = new Schema<IVideo>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    description: { type: String },
    videoUrl: { type: String, required: true },
    thumbnail: { type: String },
    sport: { type: String, required: true },
    analysisStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    aiAnalysis: {
      score: Number,
      feedback: String,
      techniqueFeedback: {
        posture: String,
        movement: String,
        timing: String,
        overall: String,
      },
      recommendations: [String],
      analyzedAt: Date,
    },
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    likedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    comments: [{ type: Schema.Types.ObjectId, ref: 'Comment' }],
    level: { type: String },
    isPublic: { type: Boolean, default: true },
    tags: [{ type: String }],
  },
  { timestamps: true }
);

export default mongoose.model<IVideo>('Video', VideoSchema);
