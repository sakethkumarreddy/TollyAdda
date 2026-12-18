import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { Subscription } from "./models/Billing.js";

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing. Copy .env.example to .env and set it.");
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

await connectDB();
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// Mark subscriptions past their end date as expired (access is also checked by date on every request).
const expire = () =>
  Subscription.updateMany({ status: "active", endDate: { $lte: new Date() } }, { status: "expired" }).catch(() => {});
expire();
setInterval(expire, 60 * 60 * 1000).unref();
