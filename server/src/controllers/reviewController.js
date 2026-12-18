import Review from "../models/Review.js";
import Content from "../models/Content.js";
import asyncHandler from "../utils/asyncHandler.js";
import { httpError } from "../utils/httpError.js";
import { isId, pageParams, paginated } from "../utils/helpers.js";

export const listForContent = asyncHandler(async (req, res) => {
  if (!isId(req.params.id)) throw httpError(404, "Title not found");
  const p = pageParams(req.query, 10, 50);
  const f = { content: req.params.id, status: "visible" };
  const [items, total] = await Promise.all([
    Review.find(f).sort({ createdAt: -1 }).skip(p.skip).limit(p.limit).populate("user", "name").populate("profile", "name avatar").lean(),
    Review.countDocuments(f),
  ]);
  res.json(paginated(items, total, p));
});

// Creates the user's review for a title, or updates it if one already exists.
export const upsert = asyncHandler(async (req, res) => {
  if (!isId(req.params.id) || !(await Content.exists({ _id: req.params.id, isPublished: true }))) throw httpError(404, "Title not found");
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw httpError(400, "Rating must be between 1 and 5");
  const review = await Review.findOneAndUpdate(
    { user: req.user._id, content: req.params.id },
    { $set: { rating, comment: String(req.body.comment || "").slice(0, 1000), profile: req.profile?._id, status: "visible" } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  await Review.recalc(req.params.id);
  res.status(201).json(review);
});

export const mine = asyncHandler(async (req, res) => {
  if (!isId(req.params.id)) throw httpError(404, "Title not found");
  res.json(await Review.findOne({ user: req.user._id, content: req.params.id }));
});

export const remove = asyncHandler(async (req, res) => {
  if (!isId(req.params.id)) throw httpError(404, "Review not found");
  const review = await Review.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!review) throw httpError(404, "Review not found");
  await Review.recalc(review.content);
  res.json({ ok: true });
});
