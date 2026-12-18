import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    profile: { type: mongoose.Schema.Types.ObjectId, ref: "Profile" },
    content: { type: mongoose.Schema.Types.ObjectId, ref: "Content", required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "", maxlength: 1000, trim: true },
    status: { type: String, enum: ["visible", "hidden"], default: "visible" },
  },
  { timestamps: true }
);
reviewSchema.index({ user: 1, content: 1 }, { unique: true });

// Recompute the cached average rating on the title.
reviewSchema.statics.recalc = async function (contentId) {
  const [r] = await this.aggregate([
    { $match: { content: new mongoose.Types.ObjectId(contentId), status: "visible" } },
    { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } },
  ]);
  await mongoose.model("Content").findByIdAndUpdate(contentId, {
    avgRating: r ? Math.round(r.avg * 10) / 10 : 0,
    ratingCount: r ? r.n : 0,
  });
};

export default mongoose.model("Review", reviewSchema);
