import mongoose from "mongoose";

const { Schema } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });

const watchlistSchema = new Schema({ profile: ref("Profile"), content: ref("Content") }, { timestamps: true });
watchlistSchema.index({ profile: 1, content: 1 }, { unique: true });

// One history row per profile + title (latest position wins).
const historySchema = new Schema({
  profile: ref("Profile"),
  content: ref("Content"),
  season: Number,
  episode: Number,
  progressSeconds: { type: Number, default: 0 },
  watchedAt: { type: Date, default: Date.now },
});
historySchema.index({ profile: 1, content: 1 }, { unique: true });
historySchema.index({ profile: 1, watchedAt: -1 });

export const Watchlist = mongoose.model("Watchlist", watchlistSchema);
export const History = mongoose.model("History", historySchema);
