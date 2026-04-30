import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IComment extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  userName: string;
  userProfilePicture?: string;
  content: string;
  videoId?: Types.ObjectId;
  postId?: Types.ObjectId;
  likes: number;
  likedBy: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const CommentSchema = new Schema<IComment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, required: true },
    userProfilePicture: { type: String },
    content: { type: String, required: true },
    videoId: { type: Schema.Types.ObjectId, ref: 'Video' },
    postId: { type: Schema.Types.ObjectId, ref: 'CommunityPost' },
    likes: { type: Number, default: 0 },
    likedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export default mongoose.model<IComment>('Comment', CommentSchema);
