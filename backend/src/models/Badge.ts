import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IBadge extends Document {
  _id: Types.ObjectId;
  name: string;
  description: string;
  icon: string;
  criteria: string; // Description of how to earn this badge
  type: 'achievement' | 'milestone' | 'special';
}

const BadgeSchema = new Schema<IBadge>({
  name: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  icon: { type: String },
  criteria: { type: String },
  type: {
    type: String,
    enum: ['achievement', 'milestone', 'special'],
    default: 'achievement',
  },
});

export default mongoose.model<IBadge>('Badge', BadgeSchema);
