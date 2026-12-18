import crypto from "crypto";
import { Plan, Coupon, Payment, Subscription } from "../models/Billing.js";
import asyncHandler from "../utils/asyncHandler.js";
import { httpError } from "../utils/httpError.js";
import { isId } from "../utils/helpers.js";
import { activeSubscription } from "../utils/subscription.js";

const MODE = () => (process.env.PAYMENT_MODE === "razorpay" ? "razorpay" : "mock");

const findPlan = async (id) => {
  const plan = isId(id) ? await Plan.findOne({ _id: id, isActive: true }) : null;
  if (!plan) throw httpError(404, "Plan not found");
  return plan;
};

const findCoupon = async (code) => {
  if (!code) return null;
  const coupon = await Coupon.findOne({ code: String(code).trim().toUpperCase() });
  const problem = coupon ? coupon.problem() : "Invalid coupon code";
  if (problem) throw httpError(400, problem);
  return coupon;
};

// The server always computes the price; the client never sends an amount.
const price = (plan, coupon) => {
  const discount = coupon ? coupon.discountFor(plan.price) : 0;
  return { originalAmount: plan.price, discount, amount: Math.max(0, plan.price - discount) };
};

// Turns a successful payment into an active subscription.
const activate = async (payment, paymentId) => {
  const plan = await Plan.findById(payment.plan);
  const now = new Date();
  await Subscription.updateMany({ user: payment.user, status: "active" }, { status: "cancelled" });
  const sub = await Subscription.create({
    user: payment.user,
    plan: plan._id,
    startDate: now,
    endDate: new Date(now.getTime() + plan.durationDays * 86400000),
    payment: payment._id,
  });
  payment.status = "paid";
  payment.paymentId = paymentId;
  await payment.save();
  if (payment.couponId) await Coupon.updateOne({ _id: payment.couponId }, { $inc: { usedCount: 1 } });
  return sub;
};

export const listPlans = asyncHandler(async (req, res) => {
  res.json(await Plan.find({ isActive: true }).sort({ price: 1 }));
});

export const validateCoupon = asyncHandler(async (req, res) => {
  const plan = await findPlan(req.body.planId);
  const coupon = await findCoupon(req.body.code);
  if (!coupon) throw httpError(400, "Enter a coupon code");
  res.json({ code: coupon.code, ...price(plan, coupon) });
});

export const createOrder = asyncHandler(async (req, res) => {
  const plan = await findPlan(req.body.planId);
  const coupon = await findCoupon(req.body.couponCode);
  const { originalAmount, amount } = price(plan, coupon);
  const base = { user: req.user._id, plan: plan._id, couponId: coupon?._id, couponCode: coupon?.code, originalAmount, amount };

  if (amount === 0) {
    const payment = await Payment.create({ ...base, gateway: "none", orderId: `free_${crypto.randomUUID()}` });
    return res.status(201).json({ free: true, subscription: await activate(payment, "free") });
  }

  if (MODE() === "mock") {
    const payment = await Payment.create({ ...base, gateway: "mock", orderId: `order_mock_${crypto.randomUUID()}` });
    return res.status(201).json({ mode: "mock", orderId: payment.orderId, amount, currency: payment.currency });
  }

  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret } = process.env;
  if (!id || !secret) throw httpError(500, "Payment gateway is not configured");
  const r = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64") },
    body: JSON.stringify({ amount: Math.round(amount * 100), currency: "INR", receipt: `sub_${Date.now()}` }),
  });
  if (!r.ok) throw httpError(502, "Could not create payment order");
  const order = await r.json();
  const payment = await Payment.create({ ...base, gateway: "razorpay", orderId: order.id });
  res.status(201).json({ mode: "razorpay", orderId: order.id, keyId: id, amount, currency: payment.currency });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const { orderId, paymentId, signature } = req.body;
  // Atomically claim the order so double-clicks can't activate twice.
  const payment = await Payment.findOneAndUpdate(
    { orderId: String(orderId), user: req.user._id, status: "created" },
    { status: "processing" },
    { new: true }
  );
  if (!payment) throw httpError(400, "Order not found or already processed");

  if (payment.gateway === "razorpay") {
    const expected = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest("hex");
    const a = Buffer.from(expected), b = Buffer.from(String(signature || ""));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      payment.status = "failed";
      await payment.save();
      throw httpError(400, "Payment verification failed");
    }
  }
  const subscription = await activate(payment, paymentId || `pay_mock_${crypto.randomUUID()}`);
  res.json({ ok: true, subscription });
});

export const mySubscription = asyncHandler(async (req, res) => {
  const [subscription, payments] = await Promise.all([
    activeSubscription(req.user._id),
    Payment.find({ user: req.user._id, status: "paid" }).sort({ createdAt: -1 }).limit(20).populate("plan", "name").lean(),
  ]);
  res.json({ subscription, payments });
});

export const cancelSubscription = asyncHandler(async (req, res) => {
  const r = await Subscription.updateMany({ user: req.user._id, status: "active" }, { status: "cancelled" });
  if (!r.modifiedCount) throw httpError(400, "No active subscription");
  res.json({ ok: true });
});
