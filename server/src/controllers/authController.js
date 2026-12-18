import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Profile from "../models/Profile.js";
import asyncHandler from "../utils/asyncHandler.js";
import { httpError } from "../utils/httpError.js";
import { activeSubscription } from "../utils/subscription.js";

// Admin sessions are shorter-lived than client sessions.
const sign = (u) =>
  jwt.sign({ id: u._id }, process.env.JWT_SECRET, {
    expiresIn: u.role === "admin" ? process.env.JWT_ADMIN_EXPIRES_IN || "8h" : process.env.JWT_EXPIRES_IN || "7d",
  });
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

// Shared credential check used by both login endpoints.
const authenticate = async (req) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() }).select("+password");
  if (!user || !(await user.matches(String(req.body.password)))) throw httpError(401, "Invalid email or password");
  if (user.isBlocked) throw httpError(403, "This account has been blocked");
  return user;
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const emailLc = String(email).toLowerCase();
  if (await User.exists({ email: emailLc })) throw httpError(409, "Email already registered");
  // role is never read from the request, so public sign-up can only create clients
  const user = await User.create({ name, email: emailLc, password, role: "user" });
  await Profile.create({ user: user._id, name: user.name });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});

// Client login: admin accounts must use the admin portal.
export const login = asyncHandler(async (req, res) => {
  const user = await authenticate(req);
  if (user.role === "admin") throw httpError(403, "Admin accounts sign in from the admin portal");
  res.json({ token: sign(user), user: publicUser(user) });
});

// Admin login: only accounts with the admin role get a token.
export const adminLogin = asyncHandler(async (req, res) => {
  const user = await authenticate(req);
  if (user.role !== "admin") throw httpError(403, "This account does not have admin access");
  res.json({ token: sign(user), user: publicUser(user) });
});

export const me = asyncHandler(async (req, res) => {
  const subscription = await activeSubscription(req.user._id);
  res.json({ user: publicUser(req.user), subscription });
});
