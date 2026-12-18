import Content from "../models/Content.js";
import { Watchlist, History } from "../models/Library.js";
import asyncHandler from "../utils/asyncHandler.js";
import { httpError } from "../utils/httpError.js";
import { isId } from "../utils/helpers.js";
import { baseFilter, CARD } from "./contentController.js";
import { canWatchPremium } from "../utils/subscription.js";

const visibleTitle = async (req, id) => {
  const doc = isId(id) ? await Content.findOne({ ...baseFilter(req), _id: id }).select("isPremium") : null;
  if (!doc) throw httpError(404, "Title not found");
  return doc;
};

// ---- Watchlist ----
export const getWatchlist = asyncHandler(async (req, res) => {
  const rows = await Watchlist.find({ profile: req.profile._id })
    .sort({ createdAt: -1 })
    .populate({ path: "content", select: CARD, match: baseFilter(req) })
    .lean();
  res.json(rows.map((r) => r.content).filter(Boolean));
});

export const addToWatchlist = asyncHandler(async (req, res) => {
  await visibleTitle(req, req.params.contentId);
  await Watchlist.updateOne(
    { profile: req.profile._id, content: req.params.contentId },
    { $setOnInsert: { profile: req.profile._id, content: req.params.contentId } },
    { upsert: true }
  );
  res.status(201).json({ ok: true });
});

export const removeFromWatchlist = asyncHandler(async (req, res) => {
  await Watchlist.deleteOne({ profile: req.profile._id, content: req.params.contentId });
  res.json({ ok: true });
});

// ---- History ----
export const getHistory = asyncHandler(async (req, res) => {
  const rows = await History.find({ profile: req.profile._id })
    .sort({ watchedAt: -1 })
    .limit(100)
    .populate({ path: "content", select: CARD, match: baseFilter(req) })
    .lean();
  res.json(rows.filter((r) => r.content));
});

// Called when the viewer presses play / reports progress. Premium titles need a subscription.
export const saveProgress = asyncHandler(async (req, res) => {
  const { contentId, season, episode, progressSeconds } = req.body;
  const title = await visibleTitle(req, contentId);
  if (title.isPremium && !(await canWatchPremium(req.user))) throw httpError(403, "This title needs an active subscription");
  const set = { progressSeconds: Math.max(0, Number(progressSeconds) || 0), watchedAt: new Date() };
  if (Number.isFinite(Number(season)) && season != null) set.season = Number(season);
  if (Number.isFinite(Number(episode)) && episode != null) set.episode = Number(episode);
  const row = await History.findOneAndUpdate(
    { profile: req.profile._id, content: contentId },
    { $set: set },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json(row);
});

export const removeHistoryItem = asyncHandler(async (req, res) => {
  if (!isId(req.params.id)) throw httpError(404, "Not found");
  await History.deleteOne({ _id: req.params.id, profile: req.profile._id });
  res.json({ ok: true });
});

export const clearHistory = asyncHandler(async (req, res) => {
  await History.deleteMany({ profile: req.profile._id });
  res.json({ ok: true });
});
