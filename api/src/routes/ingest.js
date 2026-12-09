"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express = require("express");
const CategoryCollection_1 = __importDefault(require("../models/CategoryCollection"));
const Category_1 = __importDefault(require("../models/Category"));
const Config_1 = __importDefault(require("../models/Config"));
const Job_1 = __importDefault(require("../models/Job"));
const auth_1 = require("./auth");
const sanitize_1 = require("./sanitize");
const fs = require("fs");
const ingest = express.Router();
function getJobFromRequest(req) {
    const jobDir = Config_1.default.getInstance().holdingArea + req.params.category + "/" + req.params.job;
    return fs.existsSync(jobDir) ? Job_1.default.build(jobDir) : null;
}
ingest.get("/", auth_1.requireToken, function (req, res) {
    const categoryCollection = new CategoryCollection_1.default(Config_1.default.getInstance().holdingArea);
    res.json(categoryCollection.raw());
});
ingest.get("/:category", (0, sanitize_1.sanitizeParameters)(), auth_1.requireToken, function (req, res) {
    const categoryDir = Config_1.default.getInstance().holdingArea + req.params.category;
    if (!fs.existsSync(categoryDir)) {
        return res.status(404).json({ error: "Not Found" });
    }
    const category = new Category_1.default(categoryDir);
    res.json(category.raw());
});
ingest.get("/:category/:job", (0, sanitize_1.sanitizeParameters)(), auth_1.requireToken, function (req, res) {
    const job = getJobFromRequest(req);
    if (job == null) {
        return res.status(404).json({ error: "Job not found" });
    }
    res.json(job.metadata.raw);
});
ingest.get("/:category/:job/status", (0, sanitize_1.sanitizeParameters)(), auth_1.requireToken, function (req, res) {
    const job = getJobFromRequest(req);
    if (job == null) {
        return res.status(404).json({ error: "Job not found" });
    }
    res.json(job.metadata.status);
});
ingest.put("/:category/:job/derivatives", (0, sanitize_1.sanitizeParameters)(), auth_1.requireToken, async function (req, res) {
    const job = getJobFromRequest(req);
    if (job == null) {
        return res.status(404).json({ error: "Job not found" });
    }
    await job.makeDerivatives();
    res.json({ status: "ok" });
});
ingest.put("/:category/:job/ingest", (0, sanitize_1.sanitizeParameters)(), auth_1.requireToken, async function (req, res) {
    const job = getJobFromRequest(req);
    if (job == null) {
        return res.status(404).json({ error: "Job not found" });
    }
    await job.ingest();
    res.json({ status: "ok" });
});
ingest.put("/:category/:job", (0, sanitize_1.sanitizeParameters)(), auth_1.requireToken, function (req, res) {
    const job = getJobFromRequest(req);
    const raw = req.body;
    try {
        if (job == null) {
            return res.status(404).json({ error: "Job not found" });
        }
        job.metadata.raw = raw;
        const problems = job.metadata.status.file_problems;
        if (problems.added.length > 0 || problems.deleted.length > 0) {
            throw new Error("file problem found");
        }
        job.metadata.save();
        res.json({ status: "ok" });
    }
    catch {
        res.status(500).json({ status: "error saving job" });
    }
});
ingest.get("/:category/:job/:image/:size", (0, sanitize_1.sanitizeParameters)(), auth_1.requireToken, async function (req, res) {
    const legalSizes = {
        thumb: "THUMBNAIL",
        medium: "MEDIUM",
        large: "LARGE",
    };
    const image = req.params.image;
    const size = req.params.size;
    const job = getJobFromRequest(req);
    if (job == null) {
        return res.status(404).json({ error: "Job not found" });
    }
    const deriv = await job.getImage(image).derivative(legalSizes[size] ?? "THUMBNAIL");
    res.sendFile(deriv);
});
ingest.delete("/:category/:job/:image/\\*", ingest.delete("/:category/:job/:image/\\*", (0, sanitize_1.sanitizeParameters)({ 0: /^\*$/ }), auth_1.requireToken, async function (req, res) {
    const image = req.params.image;
    const job = getJobFromRequest(req);
    if (job == null) {
        return res.status(404).json({ error: "Job not found" });
    }
    const imageObj = job.getImage(image);
    if (imageObj !== null) {
        imageObj.delete();
        res.json({ status: "ok" });
    }
    else {
        res.status(404).json({ status: "image missing" });
    }
}));
exports.default = ingest;
//# sourceMappingURL=ingest.js.map