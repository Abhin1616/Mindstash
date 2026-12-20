import test from "node:test";
import assert from "node:assert/strict";
import { buildSearchFilter } from "../utils/searchFilter.js";

// Tiny matcher for the filter shape we build, so the logic is tested without a database.
const matches = (doc, f) =>
    f.$and.every((clause) =>
        clause.$or.some((c) => {
            const [field, cond] = Object.entries(c)[0];
            return new RegExp(cond.$regex, cond.$options).test(doc[field] || "");
        })
    );

test("returns null for empty or non-string input", () => {
    assert.equal(buildSearchFilter(""), null);
    assert.equal(buildSearchFilter("   "), null);
    assert.equal(buildSearchFilter(undefined), null);
    assert.equal(buildSearchFilter({ $ne: 1 }), null);
});

test("every word must match somewhere", () => {
    const f = buildSearchFilter("database management");
    assert.equal(f.$and.length, 2);
    assert.ok(matches({ title: "Database Management Systems" }, f));
    assert.ok(matches({ subject: "Database", description: "management notes" }, f));
    assert.ok(!matches({ title: "Database design" }, f));
});

test("matches partial words and course codes, case-insensitively", () => {
    const f = buildSearchFilter("manage cs301");
    assert.ok(matches({ title: "Management", courseCode: "CS301" }, f));
});

test("special characters are escaped and cannot break the regex", () => {
    const f = buildSearchFilter("c++ (notes");
    assert.ok(matches({ title: "C++ (notes) unit 1" }, f));
    assert.ok(!matches({ title: "cc notes" }, f));
});

test("caps at 6 words", () => {
    assert.equal(buildSearchFilter("a b c d e f g h").$and.length, 6);
});
