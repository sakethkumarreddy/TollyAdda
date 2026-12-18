import mongoose from "mongoose";
import { RATINGS } from "../utils/helpers.js";

const profileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 30 },
    avatar: { type: Number, default: 0, min: 0, max: 11 },
    isKids: { type: Boolean, default: false },
    maxAgeRating: { type: String, enum: RATINGS, default: "R" },
    language: { type: String, default: "English" },
  },
  { timestamps: true }
);

// Kids profiles are always capped at PG-13 or lower.
profileSchema.pre("validate", async function () {
  if (this.isKids && this.maxAgeRating === "R") this.maxAgeRating = "PG";
});

export default mongoose.model("Profile", profileSchema);
