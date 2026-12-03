import mongoose from "mongoose";
import { FALLBACK_SERVICE } from "../config/responsibleServices.js";

const reportClusterSchema = new mongoose.Schema(
  {
    centroid: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number],
        required: true,
      },
    },

    centroid_embedding: {
      type: [Number],
      select: false,
      default: undefined,
    },

    district_id: {
      type: String,
      required: true,
    },

    type_id: {
      type: String,
      required: true,
    },

    report_ids: [{ type: mongoose.Schema.Types.ObjectId, ref: "Report" }],

    representative_report_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Report",
      default: null,
    },

    reports_count: {
      type: Number,
      default: 0,
    },

    responsible_service: {
      type: String,
      required: true,
      default: FALLBACK_SERVICE.name,
    },

    responsible_service_manual: {
      type: Boolean,
      default: false,
    },

    status: {
      type: String,
      enum: ["active", "resolved", "closed"],
      default: "active",
    },
  },
  {
    timestamps: {
      createdAt: "created_dt",
      updatedAt: "modified_dt",
    },
    toJSON: {
      transform: (doc, ret) => {
        delete ret.centroid_embedding;
        return ret;
      },
    },
  },
);

reportClusterSchema.index({ centroid: "2dsphere" });
reportClusterSchema.index({ type_id: 1, status: 1 });

export default mongoose.model("ReportCluster", reportClusterSchema);
