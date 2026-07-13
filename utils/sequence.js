import Counter from "../models/Counters.js";

export async function nextSequence(name) {
  const counter =
    await Counter.findByIdAndUpdate(
      name,
      {
        $inc: {
          sequence: 1,
        },
      },
      {
        new: true,
        upsert: true,
      }
    );

  return counter.sequence;
}