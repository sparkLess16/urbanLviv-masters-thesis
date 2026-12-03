import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
  {
    report_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Report",
      required: true,
    },
    kind: {
      type: String,
      enum: ["comment", "support"],
      default: "comment",
    },
    comment_content: {
      type: String,
      required: function requiredForComments() {
        return this.kind !== "support";
      },
      trim: true,
    },
    geo: {
      type: { type: String, enum: ["Point"] },
      coordinates: { type: [Number] },
    },
    via: {
      type: String,
      enum: ["hint", "submit_dialog"],
    },
    score: { type: Number, min: 0, max: 1 },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: {
      createdAt: "created_dt",
      updatedAt: "modified_dt",
    },
    autoIndex: false,
  },
);

commentSchema.index(
  { report_id: 1, created_by: 1 },
  { unique: true, partialFilterExpression: { kind: "support" } },
);

export default mongoose.model("Comment", commentSchema);
