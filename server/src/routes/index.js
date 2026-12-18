import { Router } from "express";
import { body } from "express-validator";
import { rateLimit } from "express-rate-limit";
import { protect, optionalAuth, restrictTo, loadProfile } from "../middleware/auth.js";
import { validate } from "../middleware/error.js";
import crud from "../utils/crud.js";
import { Plan, Coupon } from "../models/Billing.js";
import * as auth from "../controllers/authController.js";
import * as content from "../controllers/contentController.js";
import * as profiles from "../controllers/profileController.js";
import * as library from "../controllers/libraryController.js";
import * as reviews from "../controllers/reviewController.js";
import * as billing from "../controllers/billingController.js";
import * as admin from "../controllers/adminController.js";
import { recommend } from "../controllers/recommendController.js";

const api = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, message: { message: "Too many attempts, try again later" } });
const adminAuthLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, message: { message: "Too many admin login attempts, try again later" } });
const optUrl = (f) => body(f).optional({ values: "falsy" }).isURL({ protocols: ["http", "https"], require_protocol: true }).withMessage(`${f} must be a full http(s) URL`);

// ---- Auth ----
api.post("/auth/register", authLimiter, [
  body("name").isString().trim().isLength({ min: 2, max: 50 }).withMessage("Name must be 2-50 characters"),
  body("email").isEmail().withMessage("Enter a valid email"),
  body("password").isString().isLength({ min: 6, max: 100 }).withMessage("Password must be at least 6 characters"),
], validate, auth.register);
api.post("/auth/login", authLimiter, [
  body("email").isEmail().withMessage("Enter a valid email"),
  body("password").isString().notEmpty().withMessage("Password is required"),
], validate, auth.login);
api.post("/auth/admin/login", adminAuthLimiter, [
  body("email").isEmail().withMessage("Enter a valid email"),
  body("password").isString().notEmpty().withMessage("Password is required"),
], validate, auth.adminLogin);
api.get("/auth/me", protect, auth.me);

// ---- Catalog (public; kids filtering applies when a profile is sent) ----
const browse = [optionalAuth, loadProfile(false)];
api.get("/content", browse, content.list);
api.get("/content/home", browse, content.home);
api.get("/content/:id", browse, content.getOne);
api.get("/content/:id/reviews", reviews.listForContent);
api.get("/content/:id/reviews/mine", protect, reviews.mine);
api.post("/content/:id/reviews", protect, loadProfile(false), reviews.upsert);
api.delete("/reviews/:id", protect, reviews.remove);

// ---- Profiles ----
api.get("/profiles", protect, profiles.list);
api.post("/profiles", protect, profiles.create);
api.put("/profiles/:id", protect, profiles.update);
api.delete("/profiles/:id", protect, profiles.remove);

// ---- Library & recommendations (need an active profile) ----
const withProfile = [protect, loadProfile(true)];
api.get("/watchlist", withProfile, library.getWatchlist);
api.post("/watchlist/:contentId", withProfile, library.addToWatchlist);
api.delete("/watchlist/:contentId", withProfile, library.removeFromWatchlist);
api.get("/history", withProfile, library.getHistory);
api.post("/history", withProfile, library.saveProgress);
api.delete("/history", withProfile, library.clearHistory);
api.delete("/history/:id", withProfile, library.removeHistoryItem);
api.get("/recommendations", withProfile, recommend);

// ---- Billing ----
api.get("/plans", billing.listPlans);
api.post("/coupons/validate", protect, billing.validateCoupon);
api.post("/payments/create-order", protect, billing.createOrder);
api.post("/payments/verify", protect, billing.verifyPayment);
api.get("/subscription", protect, billing.mySubscription);
api.post("/subscription/cancel", protect, billing.cancelSubscription);

// ---- Admin ----
const a = Router();
a.use(protect, restrictTo("admin"));
a.get("/stats", admin.stats);
a.get("/users", admin.listUsers);
a.patch("/users/:id/block", admin.setBlocked);
a.delete("/users/:id", admin.deleteUser);
a.get("/releases", admin.listReleases);
a.post("/releases", [
  body("title").isString().trim().notEmpty().withMessage("Title is required"),
  body("type").isIn(["movie", "series"]).withMessage("Type must be movie or series"),
  body("releaseDate").optional({ values: "falsy" }).isISO8601().withMessage("Enter a valid release date"),
  optUrl("poster"), optUrl("backdrop"), optUrl("trailerUrl"), optUrl("videoUrl"),
], validate, admin.releaseContent);
a.patch("/content/:id/publish", admin.setPublished);
a.get("/content", admin.listContent);
a.post("/content", admin.createContent);
a.get("/content/:id", admin.getContent);
a.put("/content/:id", admin.updateContent);
a.delete("/content/:id", admin.deleteContent);
a.get("/subscriptions", admin.listSubscriptions);
a.patch("/subscriptions/:id/cancel", admin.cancelSubscription);
a.get("/payments", admin.listPayments);
a.get("/reviews", admin.listReviews);
a.patch("/reviews/:id", admin.setReviewStatus);
a.delete("/reviews/:id", admin.deleteReview);
for (const [path, Model, sort] of [["plans", Plan, { price: 1 }], ["coupons", Coupon, undefined]]) {
  const h = crud(Model, sort);
  a.get(`/${path}`, h.list);
  a.post(`/${path}`, h.create);
  a.put(`/${path}/:id`, h.update);
  a.delete(`/${path}/:id`, h.remove);
}
api.use("/admin", a);

export default api;
