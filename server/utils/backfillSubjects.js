import Material from "../models/Material.js";
import { subjectKey } from "./subject.js";

// One-time, idempotent: older uploads were saved before subjectKey existed.
export default async function backfillSubjectKeys() {
    const stale = await Material.find({
        subject: { $nin: ["", null] },
        $or: [{ subjectKey: { $exists: false } }, { subjectKey: "" }, { subjectKey: null }],
    }).select("subject").lean();
    if (stale.length === 0) return 0;

    await Material.bulkWrite(
        stale.map((m) => ({
            updateOne: { filter: { _id: m._id }, update: { $set: { subjectKey: subjectKey(m.subject) } } },
        }))
    );
    return stale.length;
}
