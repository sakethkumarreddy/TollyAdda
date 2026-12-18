import Content from "../models/Content.js";
import Review from "../models/Review.js";
import { Watchlist, History } from "../models/Library.js";
import asyncHandler from "../utils/asyncHandler.js";
import { baseFilter, CARD } from "./contentController.js";

// Genre-affinity recommendations from what the profile watched, saved, or rated highly.
export const recommend = asyncHandler(async (req, res) => {
  const [hist, wl, liked] = await Promise.all([
    History.find({ profile: req.profile._id }).sort({ watchedAt: -1 }).limit(30).select("content").lean(),
    Watchlist.find({ profile: req.profile._id }).limit(30).select("content").lean(),
    Review.find({ user: req.user._id, rating: { $gte: 4 } }).limit(30).select("content").lean(),
  ]);
  const seen = [...new Set([...hist, ...wl, ...liked].map((r) => String(r.content)))];

  let topGenres = [];
  if (seen.length) {
    const counts = {};
    for (const c of await Content.find({ _id: { $in: seen } }).select("genres").lean())
      for (const g of c.genres) counts[g] = (counts[g] || 0) + 1;
    topGenres = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => g);
  }

  const filter = { ...baseFilter(req), _id: { $nin: hist.map((h) => h.content) } };
  let items = [];
  if (topGenres.length)
    items = await Content.find({ ...filter, genres: { $in: topGenres } }).select(CARD).sort({ avgRating: -1, views: -1 }).limit(20).lean();
  if (items.length < 10) {
    // New profile (or thin history): top up with what's popular.
    const have = items.map((i) => i._id);
    const extra = await Content.find({ ...filter, _id: { $nin: [...filter._id.$nin, ...have] } })
      .select(CARD).sort({ views: -1 }).limit(20 - items.length).lean();
    items = [...items, ...extra];
  }
  res.json({ items, basedOn: topGenres });
});
