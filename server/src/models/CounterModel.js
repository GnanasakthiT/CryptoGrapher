import mongoose from "mongoose";

const counterSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    seq: {
      type: Number,
      required: true,
      default: 0,
    },
  },
  {
    collection: "COUNTERS",
    versionKey: false,
  }
);

/**
 * Atomically increments and returns the next integer sequence number.
 */
counterSchema.statics.getNextSequence = async function getNextSequence(
  sequenceName
) {
  const updated = await this.findOneAndUpdate(
    { _id: sequenceName },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return updated.seq;
};

export const CounterModel = mongoose.model("Counter", counterSchema);
