// Subject names are free text (colleges and batches name electives differently),
// so we normalise them instead of forcing a fixed list.
//
//  - cleanSubject:    collapse whitespace
//  - subjectKey:      lower-cased clean name; "DBMS", "dbms " and "Dbms" share one key
//  - prettifySubject: tidy casing for brand-new subjects ("data structures" -> "Data Structures")
//  - looksLikeAcronym: a subject is always the full name, so "MPMC" or "DBMS" on its own is refused
//
// A subject only appears in filters and public stats once at least
// MIN_SUBJECT_UPLOADS notes share its key, so one-off typos never become a section.

export const MIN_SUBJECT_UPLOADS = 2;

const SMALL_WORDS = new Set(["a", "an", "and", "as", "at", "for", "in", "of", "on", "or", "the", "to", "vs", "with"]);
const ROMAN = /^(i|ii|iii|iv|v|vi|vii|viii|ix|x)$/i;

export const cleanSubject = (raw) =>
    String(raw ?? "").normalize("NFKC").replace(/\s+/g, " ").trim();

export const subjectKey = (raw) => cleanSubject(raw).toLowerCase();

export const isMeaningfulSubject = (raw) => {
    const s = cleanSubject(raw);
    return s.length >= 2 && /[\p{L}\p{N}]/u.test(s);
};

export const ACRONYM_MESSAGE = "Please enter the full subject name";

// A single short all-caps word ("MPMC", "DBMS", "OS"). Real one-word subjects such as
// "Physics" or "Chemistry" are mixed case or longer, so they pass.
export const looksLikeAcronym = (raw) => /^\p{Lu}{2,6}$/u.test(cleanSubject(raw));

export const prettifySubject = (raw) => {
    const s = cleanSubject(raw);
    const letters = s.replace(/[^\p{L}]/gu, "");
    if (!letters) return s;

    const allLower = letters === letters.toLowerCase();
    const allUpper = letters === letters.toUpperCase();
    // Mixed case ("Engineering Physics") was chosen on purpose. Anything all-lower or all-upper
    // is re-cased; acronyms are no longer kept, because a subject is the full name.
    const shouldRecase = allLower || allUpper;
    if (!shouldRecase) return s;

    return s
        .split(" ")
        .map((word, i) => {
            const lower = word.toLowerCase();
            if (ROMAN.test(lower)) return lower.toUpperCase();
            if (i > 0 && SMALL_WORDS.has(lower)) return lower;
            return lower.charAt(0).toUpperCase() + lower.slice(1);
        })
        .join(" ");
};
