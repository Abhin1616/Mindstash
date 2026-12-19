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
        maxlength: 300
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
