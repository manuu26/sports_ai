import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IVideo extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId; // Reference to User
  userName?: string;
  profilePicture?: string;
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
    poseAnalysis?: {
      modelVersion: string;
      framesAnalyzed: number;
      poseFramesAnalyzed: number;
      repsDetected: number;
      postureScore: number;
      movementScore: number;
      timingScore: number;
      keyFindings: string[];
      metrics: {
        elbowPosition?: string;
        footwork?: string;
        balance?: string;
        tempo?: string;
      };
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
  moderation?: {
    decision: 'approved' | 'rejected' | 'manual-review';
    provider: string;
    score: number;
    modelScore?: number;
    modelVersion?: string;
    framesAnalyzed?: number;
    facesAnalyzed?: number;
    prediction?: 'genuine' | 'fake';
    confidenceScore?: number;
    status: string;
    reason?: string;
    checkedAt: Date;
  };
}

const VideoSchema = new Schema<IVideo>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String },
    profilePicture: { type: String },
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
      poseAnalysis: {
        modelVersion: String,
        framesAnalyzed: Number,
        poseFramesAnalyzed: Number,
        repsDetected: Number,
        postureScore: Number,
        movementScore: Number,
        timingScore: Number,
        keyFindings: [String],
        metrics: {
          elbowPosition: String,
          footwork: String,
          balance: String,
          tempo: String,
        },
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
    moderation: {
      decision: { type: String, enum: ['approved', 'rejected', 'manual-review'], default: 'approved' },
      provider: { type: String, default: 'local-skip' },
      score: { type: Number, default: 0 },
      modelScore: { type: Number, default: 0 },
      modelVersion: { type: String },
      framesAnalyzed: { type: Number, default: 0 },
      facesAnalyzed: { type: Number, default: 0 },
      prediction: { type: String, enum: ['genuine', 'fake'] },
      confidenceScore: { type: Number, default: 0 },
      status: { type: String, default: 'passed' },
      reason: { type: String },
      checkedAt: { type: Date, default: Date.now },
    },
  },
  { timestamps: true }
);

VideoSchema.index({ isPublic: 1, createdAt: -1 });
VideoSchema.index({ userId: 1, createdAt: -1 });
VideoSchema.index({ sport: 1, createdAt: -1 });

export default mongoose.model<IVideo>('Video', VideoSchema);
