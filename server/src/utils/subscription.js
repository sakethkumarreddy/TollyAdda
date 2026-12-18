import { Subscription } from "../models/Billing.js";

export const activeSubscription = (userId) =>
  Subscription.findOne({ user: userId, status: "active", endDate: { $gt: new Date() } })
    .sort({ endDate: -1 })
    .populate("plan");

// Admins can watch everything; others need an active subscription for premium titles.
export const canWatchPremium = async (user) => user.role === "admin" || !!(await activeSubscription(user._id));
