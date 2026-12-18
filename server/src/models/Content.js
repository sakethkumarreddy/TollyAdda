import mongoose from "mongoose";
import { RATINGS } from "../utils/helpers.js";

const { Schema } = mongoose;

const episodeSchema = new Schema(
  { number: Number, title: String, duration: Number, videoUrl: String },
  { _id: false }
);
const seasonSchema = new Schema({ number: Number, title: String, episodes: [episodeSchema] }, { _id: false });

const contentSchema = new Schema(
  {
    type: { type: String, enum: ["movie", "series"], required: true },
    tmdbId: { type: Number, sparse: true, unique: true },
    originalLanguage: { type: String, default: "" },
    originCountry: { type: String, default: "" },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    genres: [String],
    releaseDate: Date,
    language: { type: String, default: "English" },
    ageRating: { type: String, enum: RATINGS, default: "PG-13" },
    poster: String,
    backdrop: String,
    trailerUrl: String,
    videoUrl: String,
    cast: [String],
    duration: Number, // minutes (movies)
    seasons: [seasonSchema],
    avgRating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    isPremium: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: true },
    publishedAt: Date, // when it went live (drives the NEW badge and the "New on Streamify" row)
  },
  { timestamps: true }
);

// Stamp the moment a title goes live (new published title, or draft -> published).
contentSchema.pre("save", function () {
  if (this.isPublished && (this.isNew ? !this.publishedAt : this.isModified("isPublished"))) this.publishedAt = new Date();
});

contentSchema.index({ publishedAt: -1 });
contentSchema.index({ type: 1, releaseDate: -1 });
contentSchema.index({ genres: 1 });
contentSchema.index({ title: 1 });
contentSchema.index({ views: -1 });
contentSchema.index({ avgRating: -1 });

export default mongoose.model("Content", contentSchema);
