import User from "../models/User.js";
import Profile from "../models/Profile.js";
import Content from "../models/Content.js";
import Review from "../models/Review.js";
import { Watchlist, History } from "../models/Library.js";
import { Payment, Subscription } from "../models/Billing.js";
import asyncHandler from "../utils/asyncHandler.js";
import { httpError } from "../utils/httpError.js";
import { escapeRegex, isId, pageParams, paginated, str } from "../utils/helpers.js";

const find = async (Model, id, label) => {
  const doc = isId(id) ? await Model.findById(id) : null;
  if (!doc) throw httpError(404, `${label} not found`);
  return doc;
};
const search = (q, fields) => {
  const s = str(q)?.trim();
  return s ? { $or: fields.map((f) => ({ [f]: new RegExp(escapeRegex(s), "i") })) } : {};
};
const page = async (Model, filter, req, { sort = { createdAt: -1 }, populate = [], select } = {}) => {
  const p = pageParams(req.query, 15);
  let query = Model.find(filter).sort(sort).skip(p.skip).limit(p.limit);
  if (select) query = query.select(select);
  for (const pop of populate) query = query.populate(...pop);
  const [items, total] = await Promise.all([query.lean(), Model.countDocuments(filter)]);
  return paginated(items, total, p);
};

// ---- Users ----
export const listUsers = asyncHandler(async (req, res) =>
  res.json(await page(User, search(req.query.q, ["name", "email"]), req)));

export const setBlocked = asyncHandler(async (req, res) => {
  const user = await find(User, req.params.id, "User");
  if (user.role === "admin") throw httpError(400, "Admins can't be blocked");
  user.isBlocked = !!req.body.isBlocked;
  await user.save();
  res.json({ id: user._id, isBlocked: user.isBlocked });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await find(User, req.params.id, "User");
  if (user.role === "admin") throw httpError(400, "Admins can't be deleted");
  const profiles = await Profile.find({ user: user._id }).distinct("_id");
  const reviewed = await Review.find({ user: user._id }).distinct("content");
  await Promise.all([
    Profile.deleteMany({ user: user._id }),
    Watchlist.deleteMany({ profile: { $in: profiles } }),
    History.deleteMany({ profile: { $in: profiles } }),
    Review.deleteMany({ user: user._id }),
    Subscription.deleteMany({ user: user._id }),
    user.deleteOne(),
  ]);
  await Promise.all(reviewed.map((c) => Review.recalc(c)));
  res.json({ ok: true });
});

// ---- Content ----
export const listContent = asyncHandler(async (req, res) => {
  const f = search(req.query.q, ["title", "cast"]);
  if (["movie", "series"].includes(req.query.type)) f.type = req.query.type;
  res.json(await page(Content, f, req, { select: "-seasons" }));
});

export const getContent = asyncHandler(async (req, res) => res.json(await find(Content, req.params.id, "Title")));

const CONTENT_FIELDS = ["type", "title", "description", "genres", "releaseDate", "language", "ageRating", "poster", "backdrop",
  "trailerUrl", "videoUrl", "cast", "duration", "seasons", "isPremium", "isPublished"];
const contentBody = (b) => Object.fromEntries(CONTENT_FIELDS.filter((k) => b[k] !== undefined).map((k) => [k, b[k]]));

export const createContent = asyncHandler(async (req, res) => res.status(201).json(await Content.create(contentBody(req.body))));

export const updateContent = asyncHandler(async (req, res) => {
  const doc = await find(Content, req.params.id, "Title");
  Object.assign(doc, contentBody(req.body));
  await doc.save();
  res.json(doc);
});

export const deleteContent = asyncHandler(async (req, res) => {
  const doc = await find(Content, req.params.id, "Title");
  await Promise.all([
    Watchlist.deleteMany({ content: doc._id }),
    History.deleteMany({ content: doc._id }),
    Review.deleteMany({ content: doc._id }),
    doc.deleteOne(),
  ]);
  res.json({ ok: true });
});

// ---- Releases: publish a newly released movie / series ----
export const releaseContent = asyncHandler(async (req, res) => {
  const publishNow = req.body.publishNow !== false;
  const doc = await Content.create({
    ...contentBody(req.body),
    releaseDate: req.body.releaseDate || new Date(),
    isPublished: publishNow,
  });
  res.status(201).json(doc);
});

export const listReleases = asyncHandler(async (req, res) => {
  const pick = "type title poster language genres releaseDate isPremium isPublished publishedAt createdAt";
  const [drafts, recent] = await Promise.all([
    Content.find({ isPublished: false }).sort({ createdAt: -1 }).limit(30).select(pick).lean(),
    Content.find({ isPublished: true }).sort({ publishedAt: -1, createdAt: -1 }).limit(12).select(pick).lean(),
  ]);
  res.json({ drafts, recent });
});

export const setPublished = asyncHandler(async (req, res) => {
  const doc = await find(Content, req.params.id, "Title");
  doc.isPublished = !!req.body.isPublished;
  await doc.save();
  res.json({ id: doc._id, isPublished: doc.isPublished, publishedAt: doc.publishedAt });
});

// ---- Subscriptions & payments ----
export const listSubscriptions = asyncHandler(async (req, res) =>
  res.json(await page(Subscription, {}, req, { populate: [["user", "name email"], ["plan", "name price"]] })));

export const cancelSubscription = asyncHandler(async (req, res) => {
  const sub = await find(Subscription, req.params.id, "Subscription");
  sub.status = "cancelled";
  await sub.save();
  res.json(sub);
});

export const listPayments = asyncHandler(async (req, res) => {
  const f = ["created", "processing", "paid", "failed"].includes(req.query.status) ? { status: req.query.status } : {};
  res.json(await page(Payment, f, req, { populate: [["user", "name email"], ["plan", "name"]] }));
});

// ---- Reviews ----
export const listReviews = asyncHandler(async (req, res) =>
  res.json(await page(Review, {}, req, { populate: [["user", "name email"], ["content", "title"]] })));

export const setReviewStatus = asyncHandler(async (req, res) => {
  const review = await find(Review, req.params.id, "Review");
  review.status = req.body.status === "hidden" ? "hidden" : "visible";
  await review.save();
  await Review.recalc(review.content);
  res.json(review);
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await find(Review, req.params.id, "Review");
  await review.deleteOne();
  await Review.recalc(review.content);
  res.json({ ok: true });
});

// ---- Dashboard ----
export const stats = asyncHandler(async (req, res) => {
  const since = new Date();
  since.setMonth(since.getMonth() - 5, 1);
  since.setHours(0, 0, 0, 0);
  const [users, movies, series, activeSubs, reviews, revenue, monthly, topRated, mostViewed] = await Promise.all([
    User.countDocuments({ role: "user" }),
    Content.countDocuments({ type: "movie" }),
    Content.countDocuments({ type: "series" }),
    Subscription.countDocuments({ status: "active", endDate: { $gt: new Date() } }),
    Review.countDocuments(),
    Payment.aggregate([{ $match: { status: "paid" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
    Payment.aggregate([
      { $match: { status: "paid", createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, total: { $sum: "$amount" } } },
      { $sort: { _id: 1 } },
    ]),
    Content.find({ ratingCount: { $gt: 0 } }).sort({ avgRating: -1, ratingCount: -1 }).limit(5).select("title type avgRating ratingCount").lean(),
    Content.find().sort({ views: -1 }).limit(5).select("title type views").lean(),
  ]);
  res.json({
    users, movies, series, activeSubs, reviews,
    revenue: revenue[0]?.total || 0,
    monthly: monthly.map((m) => ({ month: m._id, total: m.total })),
    topRated, mostViewed,
  });
});
