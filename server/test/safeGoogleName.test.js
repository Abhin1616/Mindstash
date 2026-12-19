import test from "node:test";
import assert from "node:assert/strict";
import safeGoogleName from "../utils/safeGoogleName.js";

const okForModel = (n) => /^[A-Za-z]+(?: [A-Za-z]+)*$/.test(n) && n.length >= 2 && n.length <= 40;

test("plain names are kept", () => assert.equal(safeGoogleName("abhin raj", "a@b.com"), "Abhin Raj"));
test("accents are folded, not dropped", () => assert.equal(safeGoogleName("José Zoë", "a@b.com"), "Jose Zoe"));
test("non-Latin names fall back to the email name", () => assert.equal(safeGoogleName("अभिन", "abhin.raj@gmail.com"), "Abhin Raj"));
test("one letter or empty names fall back", () => {
    assert.equal(safeGoogleName("A", "sam@x.com"), "Sam");
    assert.equal(safeGoogleName("", "1234@x.com"), "Student");
});
test("long names are cut to 40 characters and always valid", () => {
    for (const n of ["x".repeat(80), "Ab ".repeat(30), "😀😀", undefined]) assert.ok(okForModel(safeGoogleName(n, "q@x.com")), String(n));
});
