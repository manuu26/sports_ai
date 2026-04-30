import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IUser extends Document {
  _id: Types.ObjectId;
  firebaseUid?: string;
  name: string;
  email: string;
  password?: string;
  phone?: string;
  profilePicture?: string;
  bio?: string;
  sports: string[]; // Array of sports they participate in
  level: 'beginner' | 'intermediate' | 'advanced' | 'professional';
  location: string;
  createdAt: Date;
  updatedAt: Date;
  isVerified: boolean;
  role: 'athlete' | 'coach' | 'official' | 'admin';
  badges: Types.ObjectId[]; // Array of badge IDs
  totalVideosUploaded: number;
  followers: Types.ObjectId[];
  following: Types.ObjectId[];
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    firebaseUid: { type: String, unique: true, sparse: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String },
    phone: { type: String },
    profilePicture: { type: String },
    bio: { type: String },
    sports: [{ type: String }],
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'professional'],
      default: 'beginner',
    },
    location: { type: String },
    isVerified: { type: Boolean, default: false },
    role: {
      type: String,
      enum: ['athlete', 'coach', 'official', 'admin'],
      default: 'athlete',
    },
    badges: [{ type: Schema.Types.ObjectId, ref: 'Badge' }],
    totalVideosUploaded: { type: Number, default: 0 },
    followers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export default mongoose.model<IUser>('User', UserSchema);
