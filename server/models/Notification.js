import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    message: {
        type: String,
        required: true,
        maxlength: 300,
        // A long title plus several broken rules can pass 300 characters; cut instead of failing.
        set: (v) => (typeof v === "string" && v.length > 300 ? `${v.slice(0, 297)}...` : v)
    },
    seen: {
        type: Boolean,
        default: false
    },
    // Optional: what the notification is about (e.g. "report_accepted", "material_deleted").
    type: {
        type: String,
        default: ""
    },
    relatedMaterial: {
        type: mongoose.Schema.Types.ObjectId,
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Notification = mongoose.model("Notification", notificationSchema);
export default Notification;
