import test from "node:test";
import assert from "node:assert/strict";
import { escapeRegex } from "../utils/escapeRegex.js";

test("escapes regex metacharacters", () => {
    assert.equal(escapeRegex("a.b*c"), "a\\.b\\*c");
    assert.equal(escapeRegex("(a+)+$"), "\\(a\\+\\)\\+\\$");
});

test("escaped input matches literally and cannot cause catastrophic patterns", () => {
    const re = new RegExp(escapeRegex("(a+)+$"), "i");
    assert.ok(re.test("x(a+)+$y"));
    assert.ok(!re.test("aaaaaaaaaaaaaaaaaaaaaaaa!"));
});

test("plain words are unchanged", () => {
    assert.equal(escapeRegex("operating systems"), "operating systems");
});
