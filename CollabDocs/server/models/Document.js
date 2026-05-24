const mongoose = require("mongoose");

const DocumentSchema = new mongoose.Schema(
  {
    _id: String,

    title: {
      type: String,
      default: "Untitled Document",
      trim: true,
    },

    data: {
      type: Object,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "Document",
  DocumentSchema
);