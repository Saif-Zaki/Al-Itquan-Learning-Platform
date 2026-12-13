import mongoose from 'mongoose';
import User from './User.js';
import { UserRole, RELATION_TYPES, RelationType } from '../constants/enums.js';

const parentSchema = new mongoose.Schema({
  relationType: { type: String, enum: RELATION_TYPES, default: RelationType.GUARDIAN },
});

parentSchema.pre('deleteOne', { document: true, query: false }, async function cleanupParent() {
  await mongoose.model('ParentChildLink').deleteMany({ parent: this._id }, { session: this.$session() });
});

const Parent = User.discriminator('Parent', parentSchema, { value: UserRole.PARENT });
export default Parent;
