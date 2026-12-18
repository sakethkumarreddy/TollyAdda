import "dotenv/config";
import mongoose from "mongoose";
import User from "./models/User.js";
import Profile from "./models/Profile.js";
import Content from "./models/Content.js";
import { Plan, Coupon } from "./models/Billing.js";

// Seeds an admin, a demo user, plans, coupons and sample (fictional) titles. Safe to re-run.
await mongoose.connect(process.env.MONGO_URI);

const ensureUser = async (name, email, password, role) => {
  let u = await User.findOne({ email });
  if (!u) {
    u = await User.create({ name, email, password, role });
    await Profile.create({ user: u._id, name });
  }
  return u;
};
await ensureUser("Admin", process.env.ADMIN_EMAIL || "admin@streamify.test", process.env.ADMIN_PASSWORD || "Admin@123", "admin");
await ensureUser("Demo User", "demo@streamify.test", "Demo@123", "user");

if (!(await Plan.countDocuments())) {
  await Plan.insertMany([
    { name: "Basic", price: 149, durationDays: 30, maxProfiles: 2, features: ["Premium titles", "2 profiles", "HD streaming"] },
    { name: "Standard", price: 399, durationDays: 90, maxProfiles: 4, features: ["Premium titles", "4 profiles", "Full HD", "Save 10%"] },
    { name: "Premium", price: 1299, durationDays: 365, maxProfiles: 6, features: ["Premium titles", "6 profiles", "4K streaming", "Best value"] },
  ]);
}
if (!(await Coupon.countDocuments())) {
  await Coupon.insertMany([
    { code: "WELCOME20", discountType: "percent", value: 20 },
    { code: "FLAT50", discountType: "flat", value: 50 },
  ]);
}

if (!(await Content.countDocuments())) {
  const GENRES = ["Action", "Comedy", "Drama", "Thriller", "Sci-Fi", "Romance", "Animation", "Family", "Mystery", "Fantasy"];
  const A = ["Midnight", "Silent", "Crimson", "Golden", "Hidden", "Last", "Broken", "Electric", "Wild", "Paper", "Iron", "Neon"];
  const B = ["Harbor", "Echo", "Orbit", "Garden", "Frontier", "Signal", "Kingdom", "Season", "Horizon", "Letter", "Circuit", "River"];
  const CAST = ["Aarav Mehta", "Isha Verma", "Rohan Das", "Meera Nair", "Kabir Singh", "Tara Iyer", "Vihaan Rao", "Anaya Shah", "Dev Malhotra", "Nisha Kapoor"];
  const LANGS = ["English", "Hindi", "Telugu", "Tamil"];
  const RATE = ["G", "PG", "PG", "PG-13", "PG-13", "R"];
  const pick = (arr, i, n = 1) => Array.from({ length: n }, (_, k) => arr[(i * 3 + k * 5) % arr.length]);

  const items = Array.from({ length: 36 }, (_, i) => {
    const title = `${A[i % A.length]} ${B[(i * 5 + 2) % B.length]}`;
    const type = i % 3 === 0 ? "series" : "movie";
    const genres = [...new Set(pick(GENRES, i, 2))];
    const kidsFriendly = genres.some((g) => ["Animation", "Family"].includes(g));
    const seed = encodeURIComponent(title.toLowerCase().replace(/\s+/g, "-"));
    return {
      type,
      title,
      description: `${title} is a gripping ${genres.join(" / ").toLowerCase()} ${type === "series" ? "series" : "film"} about people caught between loyalty and ambition. (Sample data)`,
      genres,
      releaseDate: new Date(Date.UTC(2015 + (i % 12), (i * 5) % 12, 1 + (i % 27))),
      language: LANGS[i % LANGS.length],
      ageRating: kidsFriendly ? RATE[i % 3] : RATE[3 + (i % 3)],
      poster: `https://picsum.photos/seed/${seed}/400/600`,
      backdrop: `https://picsum.photos/seed/${seed}-bg/1280/720`,
      cast: pick(CAST, i, 3),
      duration: type === "movie" ? 85 + ((i * 7) % 60) : undefined,
      seasons: type === "series"
        ? Array.from({ length: 1 + (i % 3) }, (_, s) => ({
            number: s + 1,
            title: `Season ${s + 1}`,
            episodes: Array.from({ length: 6 }, (_, e) => ({ number: e + 1, title: `Episode ${e + 1}`, duration: 38 + e * 2 })),
          }))
        : [],
      isPremium: i % 4 === 0,
      views: (i * 37) % 500,
    };
  });
  await Content.insertMany(items);
}

console.log("Seed complete.");
console.log(`Admin: ${process.env.ADMIN_EMAIL || "admin@streamify.test"} / ${process.env.ADMIN_PASSWORD || "Admin@123"}`);
console.log("Demo user: demo@streamify.test / Demo@123");
await mongoose.disconnect();
