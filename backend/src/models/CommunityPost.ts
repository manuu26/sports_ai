import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ICommunityPost extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  userName: string;
  userProfilePicture?: string;
  content: string;
  sport?: string;
  image?: string;
  likes: number;
  likedBy: Types.ObjectId[];
  comments: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const CommunityPostSchema = new Schema<ICommunityPost>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, required: true },
    userProfilePicture: { type: String },
    content: { type: String, required: true },
    sport: { type: String },
    image: { type: String },
    likes: { type: Number, default: 0 },
    likedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    comments: [{ type: Schema.Types.ObjectId, ref: 'Comment' }],
  },
  { timestamps: true }
);

export default mongoose.model<ICommunityPost>('CommunityPost', CommunityPostSchema);
