// Mirrors server/utils/subject.js. A subject is always the full name, so a single short
// all-caps word ("MPMC", "DBMS") is refused. The server enforces the same rule.
export const ACRONYM_MESSAGE = "Please enter the full subject name";
export const looksLikeAcronym = (raw) => /^\p{Lu}{2,6}$/u.test(String(raw ?? "").trim().replace(/\s+/g, " "));
