import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Profile from "../models/Profile.js";
import asyncHandler from "../utils/asyncHandler.js";
import { httpError } from "../utils/httpError.js";
import { isId } from "../utils/helpers.js";

const userFromRequest = async (req) => {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return null;
  try {
    const { id } = jwt.verify(h.slice(7), process.env.JWT_SECRET);
    const user = await User.findById(id);
    return user && !user.isBlocked ? user : null;
  } catch {
    return null;
  }
};

export const optionalAuth = asyncHandler(async (req, res, next) => {
  req.user = await userFromRequest(req);
  next();
});

export const protect = asyncHandler(async (req, res, next) => {
  const user = await userFromRequest(req);
  if (!user) throw httpError(401, "Please log in");
  req.user = user;
  next();
});

export const restrictTo = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : next(httpError(403, "You don't have access to this"));

// Reads the active profile from the x-profile-id header and checks it belongs to the user.
export const loadProfile = (required = false) =>
  asyncHandler(async (req, res, next) => {
    const id = req.headers["x-profile-id"];
    if (id && req.user) {
      req.profile = isId(id) ? await Profile.findOne({ _id: id, user: req.user._id }) : null;
      if (!req.profile) throw httpError(400, "Invalid profile");
    }
    if (required && !req.profile) throw httpError(400, "Select a profile first");
    next();
  });
