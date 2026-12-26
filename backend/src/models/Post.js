import mongoose from 'mongoose';

const { Schema } = mongoose;

// Embedding reactions and comments means we only need users and posts collections.
const person = {
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  username: { type: String, required: true }
};
const likeSchema = new Schema(person, { _id: false });
const commentSchema = new Schema({
  ...person,
  text: { type: String, required: true, maxlength: 500 },
  createdAt: { type: Date, default: Date.now }
});
const postSchema = new Schema({
  author: { type: new Schema(person, { _id: false }), required: true },
  text: { type: String, default: '', maxlength: 2000 },
  image: { type: String, default: '' },
  likes: { type: [likeSchema], default: [] },
  comments: { type: [commentSchema], default: [] }
}, { timestamps: true, collection: 'posts' });
postSchema.index({ createdAt: -1, _id: -1 });
postSchema.index({ 'author.userId': 1, createdAt: -1, _id: -1 });
postSchema.pre('validate', function () {
  if (!this.text?.trim() && !this.image) this.invalidate('text', 'Add text or an image.');
});

export const Post = mongoose.model('Post', postSchema);
