import mongoose from "mongoose";

export const locationSchema = new mongoose.Schema({
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 }
}, { _id: false });

const pinSchema = new mongoose.Schema({
    issueType: { type: String, required: true },
    issueKey: { type: String, required: true, index: true },
    location: { type: locationSchema, required: true }
}, { timestamps: true, collection: "street_pins" });

export default mongoose.model("Pin", pinSchema);
