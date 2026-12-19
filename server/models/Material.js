import mongoose from "mongoose";
import { subjectKey } from "../utils/subject.js";

const materialSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    description: {
        type: String,
        trim: true,
        maxlength: 500,
        required: true
    },
    fileUrl: {
        type: String,
        required: true
    },
    fileType: {
        type: String,
        enum: ['pdf', 'image'],
        required: true
    },
    // What the file is: lecture notes, previous-year questions, syllabus...
    type: {
        type: String,
        enum: ["notes", "pyq", "syllabus", "assignment", "other"],
        default: 'notes'
    },
    // Subject name, e.g. "Engineering Physics" (optional for older uploads)
    subject: {
        type: String,
        trim: true,
        maxlength: 80,
        default: ''
    },
    // Optional course code (e.g. "CS301"). Metadata only: shown and searchable, never used to
    // group or count, because codes differ between universities and change between schemes.
    courseCode: {
        type: String,
        trim: true,
        maxlength: 20,
        default: ''
    },
    // Lower-cased, whitespace-collapsed subject. Used for grouping and filtering so
    // "DBMS", "dbms " and "Dbms" are one subject. Kept in sync by the hook below.
    subjectKey: {
        type: String,
        default: '',
        index: true
    },
    program: {
        type: String,
        required: true
    },
    branch: {
        type: String,
        required: true
    },
    semester: {
        type: Number,
        required: true,
        min: 1,
        max: 12
    },
    uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    upvotes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }],

}, { timestamps: true });

// Browse filters (program/branch/semester + newest first), uploader pages and type filter.
materialSchema.index({ program: 1, branch: 1, semester: 1, createdAt: -1 });
materialSchema.index({ uploadedBy: 1, createdAt: -1 });
materialSchema.index({ type: 1, createdAt: -1 });

materialSchema.pre("validate", function () {
    this.subjectKey = this.subject ? subjectKey(this.subject) : "";
});

const Material = mongoose.model("Material", materialSchema);
export default Material;
