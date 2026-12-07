const mongoose = require("mongoose");

const enabledLevelsSchema = new mongoose.Schema(
  {
    A1: { type: Boolean, required: true },
    A2: { type: Boolean, required: true },
    B1: { type: Boolean, required: true },
    B2: { type: Boolean, required: true },
    C1: { type: Boolean, required: true },
    C2: { type: Boolean, required: true },
  },
  { _id: false }
);

const aiSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "global",
    },
    enabledLevels: {
      type: enabledLevelsSchema,
      required: true,
    },
  },
  { timestamps: true, versionKey: false }
);

module.exports = mongoose.model("AiSetting", aiSettingSchema);
