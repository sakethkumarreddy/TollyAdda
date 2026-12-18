import Content from "../models/Content.js";
import { Watchlist } from "../models/Library.js";
import asyncHandler from "../utils/asyncHandler.js";
import { httpError } from "../utils/httpError.js";
import { allowedRatings, escapeRegex, isId, pageParams, paginated, str } from "../utils/helpers.js";
import { canWatchPremium } from "../utils/subscription.js";

// Every public query goes through this, so kids profiles never see restricted titles.
export const baseFilter = (req) => {
  const f = { isPublished: true };
  const allowed = allowedRatings(req.profile);
  if (allowed) f.ageRating = { $in: allowed };
  return f;
};

export const CARD = "type title poster backdrop genres releaseDate ageRating avgRating ratingCount isPremium duration language publishedAt";
const SORTS = {
  latest: { releaseDate: -1 },
  rating: { avgRating: -1, ratingCount: -1 },
  popular: { views: -1 },
  title: { title: 1 },
};

export const list = asyncHandler(async (req, res) => {
  const { type, genre, language, rating, year, minRating, q, sort } = Object.fromEntries(
    Object.entries(req.query).map(([k, v]) => [k, str(v)])
  );
  const f = baseFilter(req);
  if (type === "movie" || type === "series") f.type = type;
  if (genre) f.genres = genre;
  if (language) f.language = language;
  if (rating) f.ageRating = f.ageRating ? { $in: f.ageRating.$in.filter((r) => r === rating) } : rating;
  if (minRating) f.avgRating = { $gte: Number(minRating) || 0 };
  const y = parseInt(year);
  if (y) f.releaseDate = { $gte: new Date(Date.UTC(y, 0, 1)), $lt: new Date(Date.UTC(y + 1, 0, 1)) };
  if (q) {
    const re = new RegExp(escapeRegex(q.trim()), "i");
    f.$or = [{ title: re }, { cast: re }, { genres: re }];
  }
  const p = pageParams(req.query, 20);
  const [items, total] = await Promise.all([
    Content.find(f).select(CARD).sort(SORTS[sort] || SORTS.latest).skip(p.skip).limit(p.limit).lean(),
    Content.countDocuments(f),
  ]);
  res.json(paginated(items, total, p));
});

// Everything the home page needs in one request.
export const home = asyncHandler(async (req, res) => {
  const f = baseFilter(req);
  const row = (sort) => Content.find(f).select(CARD).sort(sort).limit(15).lean();
  const [hero, trending, latest, topRated] = await Promise.all([
    Content.find(f).select("-seasons").sort({ views: -1 }).limit(5).lean(),
    row({ views: -1 }),
    row({ publishedAt: -1, createdAt: -1 }),
    row({ avgRating: -1, ratingCount: -1 }),
  ]);
  res.json({ hero, trending, latest, topRated });
});

export const getOne = asyncHandler(async (req, res) => {
  if (!isId(req.params.id)) throw httpError(404, "Title not found");
  const doc = await Content.findOneAndUpdate({ ...baseFilter(req), _id: req.params.id }, { $inc: { views: 1 } }, { new: true }).lean();
  if (!doc) throw httpError(404, "Title not found");

  const locked = doc.isPremium && !(req.user && (await canWatchPremium(req.user)));
  if (locked) {
    delete doc.videoUrl;
    doc.seasons?.forEach((s) => s.episodes?.forEach((e) => delete e.videoUrl));
  }
  const inWatchlist = req.profile ? !!(await Watchlist.exists({ profile: req.profile._id, content: doc._id })) : false;
  res.json({ ...doc, locked, inWatchlist });
});
