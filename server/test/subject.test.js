import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { cleanSubject, subjectKey, prettifySubject, isMeaningfulSubject, looksLikeAcronym, MIN_SUBJECT_UPLOADS } from "../utils/subject.js";
import uploadSchema from "../joiSchemas/uploadSchema.js";
import Material from "../models/Material.js";

test("key ignores case and extra whitespace", () => {
    assert.equal(subjectKey("  Database  Management Systems "), "database management systems");
    assert.equal(subjectKey("Data   Structures"), subjectKey("data structures"));
});

test("clean collapses whitespace", () => {
    assert.equal(cleanSubject("  Engineering \t Physics\n"), "Engineering Physics");
    assert.equal(cleanSubject(null), "");
});

test("prettify fixes lazy casing but keeps deliberate casing", () => {
    assert.equal(prettifySubject("data structures and algorithms"), "Data Structures and Algorithms");
    assert.equal(prettifySubject("ENGINEERING PHYSICS"), "Engineering Physics");
    assert.equal(prettifySubject("Operating Systems"), "Operating Systems");
    assert.equal(prettifySubject("mathematics ii"), "Mathematics II");
});

test("prettify no longer preserves short acronyms", () => {
    assert.equal(prettifySubject("DBMS"), "Dbms");
    assert.equal(prettifySubject("DATA STRUCTURES"), "Data Structures");
});

test("a single short all-caps word is treated as an acronym", () => {
    for (const s of ["MPMC", "DBMS", "OS", "DSA", "OOPS"]) assert.equal(looksLikeAcronym(s), true, s);
    for (const s of ["Physics", "PHYSICS", "Chemistry", "Mathematics II", "Data Structures", "C Programming", "DBMS Lab", "Dbms", "MPMC Lab"])
        assert.equal(looksLikeAcronym(s), false, s);
});

const baseUpload = { title: "t", description: "d", program: "B.Tech", branch: "CSE", semester: 3 };
test("upload schema: acronym is refused with a clear message, real names pass", () => {
    const bad = uploadSchema.validate({ ...baseUpload, subject: "MPMC" });
    assert.equal(bad.error?.details[0].message, "Please enter the full subject name");
    for (const subject of ["Physics", "Microprocessors and Microcontrollers"]) {
        const ok = uploadSchema.validate({ ...baseUpload, subject });
        assert.equal(ok.error?.details[0].message, undefined, subject);
    }
});

test("upload schema: course code is optional, trimmed and capped at 20", () => {
    const base = { ...baseUpload, subject: "Physics" };
    assert.equal(uploadSchema.validate(base).value.courseCode, "");
    assert.equal(uploadSchema.validate({ ...base, courseCode: "  CS301 " }).value.courseCode, "CS301");
    assert.ok(uploadSchema.validate({ ...base, courseCode: "x".repeat(21) }).error);
});

test("junk is rejected, real names pass", () => {
    assert.equal(isMeaningfulSubject("!!"), false);
    assert.equal(isMeaningfulSubject("a"), false);
    assert.equal(isMeaningfulSubject("C"), false); // too short on its own; users type "C Programming"
    assert.equal(isMeaningfulSubject("C Programming"), true);
    assert.equal(isMeaningfulSubject("ഭൗതികശാസ്ത്രം"), true);
});

test("a subject needs more than one note to be listed", () => {
    assert.ok(MIN_SUBJECT_UPLOADS >= 2);
});

test("Material keeps subjectKey in sync with subject", async () => {
    const doc = new Material({
        title: "t", description: "d", fileUrl: "https://x/y.pdf", fileType: "pdf",
        program: "B.Tech", branch: "CSE", semester: 3, uploadedBy: new mongoose.Types.ObjectId(),
        subject: "  Data   Structures ",
    });
    await doc.validate();
    assert.equal(doc.subjectKey, "data structures");

    doc.subject = "";
    await doc.validate();
    assert.equal(doc.subjectKey, "");
});

import maskEmail from "../utils/maskEmail.js";
test("maskEmail keeps two letters and the domain", () => {
    assert.equal(maskEmail("sanu@gmail.com"), "sa***@gmail.com");
    assert.equal(maskEmail("a@b.com"), "a***@b.com");
    assert.equal(maskEmail(undefined), undefined);
});
