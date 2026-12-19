// Checks the MongoDB queries that unit tests cannot reach, against the database in MONGODB_URL.
//
//   cd server
//   node scripts/atlasCheck.js            read-only
//   node scripts/atlasCheck.js --write    also runs the upvote toggle twice on one note (net change: none)
//
// It calls the real controller functions with a fake request/response, so what passes here
// passes on the site. Nothing is created or deleted, and the optional --write step puts back
// what it changes. Paste the whole output when asking for help.
import "dotenv/config";
import dns from "node:dns";
import mongoose from "mongoose";
import Material from "../models/Material.js";
import Report from "../models/Report.js";
import User from "../models/User.js";
import { getSubjects, getStats, getMaterials, toggleUpvote } from "../controllers/materialController.js";
import { getModerationSummary } from "../controllers/moderationController.js";
import { getProfileStats } from "../controllers/profileController.js";
import { getMyReports, getModerationReports } from "../controllers/reportController.js";

if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(",").map((s) => s.trim()));

const WRITE = process.argv.includes("--write");
const results = [];

const fakeRes = () => {
    const res = { statusCode: 200, body: undefined, headers: {} };
    res.status = (c) => ((res.statusCode = c), res);
    res.json = (b) => ((res.body = b), res);
    res.set = (k, v) => ((res.headers[k] = v), res);
    return res;
};

const check = async (name, fn, summarize = () => "") => {
    const t = Date.now();
    try {
        const out = await fn();
        const ms = Date.now() - t;
        results.push({ name, ok: true });
        console.log(`PASS  ${name}  (${ms} ms)  ${summarize(out)}`);
        return out;
    } catch (err) {
        results.push({ name, ok: false });
        console.log(`FAIL  ${name}\n      ${err.message}`);
        return null;
    }
};

const run = async (controller, req) => {
    const res = fakeRes();
    await controller({ query: {}, params: {}, body: {}, user: {}, ...req }, res);
    if (res.statusCode >= 400) throw new Error(`HTTP ${res.statusCode}: ${JSON.stringify(res.body)}`);
    return res.body;
};

const url = process.env.MONGODB_URL;
if (!url) {
    console.error("MONGODB_URL is not set. Put it in server/.env or set it in your shell.");
    process.exit(1);
}
try {
    await mongoose.connect(url, { serverSelectionTimeoutMS: 15000 });
} catch (err) {
    console.error(`Could not connect to the database: ${err.message}`);
    console.error("Check MONGODB_URL, and that your IP is allowed in Atlas (Network Access).");
    process.exit(1);
}
const host = mongoose.connection.host;
console.log(`Connected to ${host} / ${mongoose.connection.name}\n`);

const someUser = await User.findOne().select("_id").lean();
const someMaterial = await Material.findOne().select("_id program branch semester").lean();
console.log(`Data: ${await User.estimatedDocumentCount()} users, ${await Material.estimatedDocumentCount()} notes, ${await Report.estimatedDocumentCount()} reports\n`);

// ---- public listings and stats ----
await check("GET /subjects (default)", () => run(getSubjects, {}), (b) => `${b.subjects.length} subjects`);
await check("GET /subjects?min=1&limit=100", () => run(getSubjects, { query: { min: "1", limit: "100" } }), (b) => `${b.subjects.length} subjects`);
if (someMaterial) {
    await check("GET /subjects (program + branch + semester)", () =>
        run(getSubjects, { query: { program: someMaterial.program, branch: someMaterial.branch, semester: String(someMaterial.semester) } }),
        (b) => `${b.subjects.length} subjects`);
}
await check("GET /stats", () => run(getStats, {}), (b) => JSON.stringify(b));
await check("GET /materials (recent)", () => run(getMaterials, { query: {} }), (b) => `${b.materials.length} of ${b.totalCount}`);
await check("GET /materials (sort=top)", () => run(getMaterials, { query: { sort: "top" } }), (b) => `${b.materials.length} of ${b.totalCount}`);
await check("GET /materials (search with regex characters)", () => run(getMaterials, { query: { search: "c++ (unit 1) [notes] CS301" } }), (b) => `${b.materials.length} of ${b.totalCount}`);

// ---- moderator and profile numbers ----
await check("GET /moderation/summary", () => run(getModerationSummary, {}), (b) => JSON.stringify(b));
if (someUser) {
    const asUser = { user: { id: String(someUser._id), role: "student" } };
    await check("GET /profile/stats", () => run(getProfileStats, asUser), (b) => JSON.stringify(b));
    await check("GET /reports/myreports", () => run(getMyReports, asUser), (b) => `${b.length} reports, statuses: ${[...new Set(b.map((r) => r.status))].join(", ") || "none"}`);
    for (const status of ["pending", "resolved", "all"]) {
        await check(`GET /reports/moderation?status=${status}`, () => run(getModerationReports, { ...asUser, query: { status } }), (b) => `${b.length} reports`);
    }
}

// ---- reports left behind by deleted notes (should be 0 after the startup cleanup) ----
await check("No pending reports point at deleted notes", async () => {
    const pending = await Report.find({ status: "pending" }).select("material").lean();
    const alive = new Set((await Material.find({ _id: { $in: pending.map((r) => r.material) } }).select("_id").lean()).map((m) => String(m._id)));
    const orphans = pending.filter((r) => !alive.has(String(r.material))).length;
    if (orphans) throw new Error(`${orphans} orphan pending report(s). They are closed on the next server start.`);
    return orphans;
}, () => "0 orphans");

// ---- upvote toggle (opt-in, puts back what it changes) ----
if (WRITE && someMaterial) {
    const fakeVoter = new mongoose.Types.ObjectId();
    await check("PATCH upvote toggle on then off", async () => {
        const before = (await Material.findById(someMaterial._id).select("upvotes").lean()).upvotes.length;
        const on = await run(toggleUpvote, { params: { id: String(someMaterial._id) }, user: { id: String(fakeVoter) } });
        const off = await run(toggleUpvote, { params: { id: String(someMaterial._id) }, user: { id: String(fakeVoter) } });
        if (on.totalUpvotes !== before + 1 || off.totalUpvotes !== before) {
            await Material.updateOne({ _id: someMaterial._id }, { $pull: { upvotes: fakeVoter } }, { timestamps: false });
            throw new Error(`expected ${before} -> ${before + 1} -> ${before}, got ${on.totalUpvotes} -> ${off.totalUpvotes}`);
        }
        return { before, on: on.totalUpvotes, off: off.totalUpvotes };
    }, (o) => `${o.before} -> ${o.on} -> ${o.off}`);
} else if (!WRITE) {
    console.log("SKIP  upvote toggle (run with --write to include it)");
}

// ---- indexes the models ask for vs what Atlas has ----
for (const Model of [Material, Report]) {
    await check(`Indexes on ${Model.collection.name}`, async () => {
        await Model.init(); // lets Mongoose finish building indexes it needs
        const have = (await Model.collection.indexes()).map((i) => JSON.stringify(i.key));
        const want = Model.schema.indexes().map(([keys]) => JSON.stringify(keys));
        const missing = want.filter((k) => !have.includes(k));
        if (missing.length) throw new Error(`missing: ${missing.join(", ")}`);
        return have.length;
    }, (n) => `${n} indexes present`);
}

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed${failed ? `, ${failed} FAILED` : ""}.`);
await mongoose.disconnect();
process.exit(failed ? 1 : 0);
