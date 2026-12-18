import mongoose from "mongoose";

const { Schema } = mongoose;

const planSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    durationDays: { type: Number, required: true, min: 1 },
    features: [String],
    maxProfiles: { type: Number, default: 4, min: 1 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const couponSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    discountType: { type: String, enum: ["percent", "flat"], required: true },
    value: { type: Number, required: true, min: 0 },
    expiresAt: Date,
    usageLimit: { type: Number, default: 0 }, // 0 = unlimited
    usedCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Returns a human-readable reason if the coupon can't be used, otherwise null.
couponSchema.methods.problem = function () {
  if (!this.isActive) return "Coupon is not active";
  if (this.expiresAt && this.expiresAt < new Date()) return "Coupon has expired";
  if (this.usageLimit > 0 && this.usedCount >= this.usageLimit) return "Coupon usage limit reached";
  return null;
};
couponSchema.methods.discountFor = function (price) {
  const d = this.discountType === "percent" ? (price * Math.min(this.value, 100)) / 100 : this.value;
  return Math.min(price, Math.round(d * 100) / 100);
};

const paymentSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    plan: { type: Schema.Types.ObjectId, ref: "Plan", required: true },
    couponId: { type: Schema.Types.ObjectId, ref: "Coupon" },
    couponCode: String,
    originalAmount: Number,
    amount: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    gateway: { type: String, enum: ["mock", "razorpay", "none"], default: "mock" },
    orderId: { type: String, index: true },
    paymentId: String,
    status: { type: String, enum: ["created", "processing", "paid", "failed"], default: "created" },
  },
  { timestamps: true }
);

const subscriptionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    plan: { type: Schema.Types.ObjectId, ref: "Plan", required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: { type: String, enum: ["active", "expired", "cancelled"], default: "active" },
    payment: { type: Schema.Types.ObjectId, ref: "Payment" },
  },
  { timestamps: true }
);
subscriptionSchema.index({ user: 1, status: 1, endDate: -1 });

export const Plan = mongoose.model("Plan", planSchema);
export const Coupon = mongoose.model("Coupon", couponSchema);
export const Payment = mongoose.model("Payment", paymentSchema);
export const Subscription = mongoose.model("Subscription", subscriptionSchema);
