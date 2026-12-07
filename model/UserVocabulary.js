const mongoose = require("mongoose");

const userVocabularySchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    italian: {
      type: String,
      required: true,
      trim: true,
    },
    french: {
      type: String,
      required: true,
      trim: true,
    },
    genderOrType: {
      type: String,
      default: "expr.",
      trim: true,
    },
    level: {
      type: String,
      enum: ["A1", "A2", "B1", "B2", "C1", "C2"],
      required: true,
    },
    exampleItalian: {
      type: String,
      default: "",
      trim: true,
    },
    exampleFrench: {
      type: String,
      default: "",
      trim: true,
    },
    audioHint: {
      type: String,
      default: "",
      trim: true,
    },
    srsBox: {
      type: String,
      enum: ["today", "learning", "mastered"],
      default: "today",
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastReviewedAt: {
      type: Date,
      default: null,
    },
    nextReviewAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

userVocabularySchema.index({ userId: 1, italian: 1 }, { unique: true });

module.exports = mongoose.model("UserVocabulary", userVocabularySchema);
