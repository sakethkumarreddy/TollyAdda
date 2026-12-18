import mongoose from "mongoose";

export const RATINGS = ["G", "PG", "PG-13", "R"];

// Kids profiles may only see ratings up to maxAgeRating. Returns null when no restriction applies.
export const allowedRatings = (profile) =>
  profile?.isKids ? RATINGS.slice(0, RATINGS.indexOf(profile.maxAgeRating) + 1) : null;

export const str = (v) => (typeof v === "string" ? v : undefined);
export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const isId = (id) => mongoose.isValidObjectId(id);

export const pageParams = (q, def = 20, max = 60) => {
  const page = Math.max(1, parseInt(q.page) || 1);
  const limit = Math.min(max, Math.max(1, parseInt(q.limit) || def));
  return { page, limit, skip: (page - 1) * limit };
};

export const paginated = (items, total, { page, limit }) => ({
  items,
  total,
  page,
  pages: Math.max(1, Math.ceil(total / limit)),
});
