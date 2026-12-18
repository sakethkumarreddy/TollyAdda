import Profile from "../models/Profile.js";
import { Watchlist, History } from "../models/Library.js";
import asyncHandler from "../utils/asyncHandler.js";
import { httpError } from "../utils/httpError.js";
import { activeSubscription } from "../utils/subscription.js";
import { isId } from "../utils/helpers.js";

const FIELDS = ["name", "avatar", "isKids", "maxAgeRating", "language"];
const pick = (body) => Object.fromEntries(FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

const maxProfiles = async (user) => {
  if (user.role === "admin") return 6;
  const sub = await activeSubscription(user._id);
  return sub?.plan?.maxProfiles ?? 2; // free tier
};

export const list = asyncHandler(async (req, res) => {
  res.json(await Profile.find({ user: req.user._id }).sort({ createdAt: 1 }));
});

export const create = asyncHandler(async (req, res) => {
  const [count, limit] = await Promise.all([Profile.countDocuments({ user: req.user._id }), maxProfiles(req.user)]);
  if (count >= limit) throw httpError(403, `Your plan allows up to ${limit} profiles. Upgrade for more.`);
  res.status(201).json(await Profile.create({ ...pick(req.body), user: req.user._id }));
});

export const update = asyncHandler(async (req, res) => {
  if (!isId(req.params.id)) throw httpError(404, "Profile not found");
  const profile = await Profile.findOne({ _id: req.params.id, user: req.user._id });
  if (!profile) throw httpError(404, "Profile not found");
  Object.assign(profile, pick(req.body));
  await profile.save();
  res.json(profile);
});

export const remove = asyncHandler(async (req, res) => {
  if (!isId(req.params.id)) throw httpError(404, "Profile not found");
  if ((await Profile.countDocuments({ user: req.user._id })) <= 1) throw httpError(400, "You need at least one profile");
  const profile = await Profile.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!profile) throw httpError(404, "Profile not found");
  await Promise.all([Watchlist.deleteMany({ profile: profile._id }), History.deleteMany({ profile: profile._id })]);
  res.json({ ok: true });
});
