"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs = require("fs");
const AudioOrder_1 = __importDefault(require("./AudioOrder"));
const DocumentOrder_1 = __importDefault(require("./DocumentOrder"));
const ImageFile_1 = __importDefault(require("./ImageFile"));
const PageOrder_1 = __importDefault(require("./PageOrder"));
const VideoOrder_1 = __importDefault(require("./VideoOrder"));
class JobMetadata {
    job;
    page = null;
    _filename;
    _order = null;
    _documents = null;
    _audio = null;
    _video = null;
    published = false;
    constructor(job) {
        this.job = job;
        this._filename = this.job.dir + "/job.json";
        if (fs.existsSync(this._filename)) {
            const json = fs.readFileSync(this._filename, "utf-8");
            this.raw = JSON.parse(json);
        }
    }
    get dublinCore() {
        const filename = this.job.dir + "/dc.xml";
        return fs.existsSync(filename) ? fs.readFileSync(filename).toString() : "";
    }
    get ingestLockfile() {
        return this.job.dir + "/ingest.lock";
    }
    get raw() {
        return {
            order: this.order.raw,
            published: this.published,
        };
    }
    set raw(data) {
        this._order = PageOrder_1.default.fromRaw(data.order);
        this.published = data.published;
    }
    get derivativeLockfile() {
        return this.job.dir + "/derivatives.lock";
    }
    get derivativeStatus() {
        const lockfileExists = fs.existsSync(this.derivativeLockfile);
        const status = {
            expected: 0,
            processed: 0,
            building: lockfileExists,
        };
        this.order.pages.forEach((page) => {
            const image = ImageFile_1.default.build(this.job.dir + "/" + page.filename);
            Object.keys(image.sizes).forEach((key) => {
                status.expected += 1;
                if (fs.existsSync(image.derivativePath(key))) {
                    status.processed += 1;
                }
            });
        });
        return status;
    }
    get uploadTime() {
        const undefined_time = 2000;
        let mtime = undefined_time;
        this.order.pages.forEach((page) => {
            const path = this.job.dir + "/" + page.filename;
            try {
                const file = fs.statSync(path);
                const current = file.mtime.getTime() / 1000;
                if (current != null) {
                    if (current > mtime) {
                        mtime = current;
                    }
                }
            }
            catch (e) {
                // If there was an error accessing the file, just skip it; this
                // can happen if a page is deleted from a job after it has been
                // saved.
                console.error(e);
            }
        });
        if (mtime == undefined_time) {
            const dir = fs.statSync(this.job.dir);
            mtime = dir.mtime.getTime() / 1000;
        }
        return mtime;
    }
    get fileProblems() {
        const fromJson = this.order.raw.map(function (page) {
            return page.filename;
        });
        const fromFile = PageOrder_1.default.fromJob(this.job).raw.map(function (page) {
            return page.filename;
        });
        return {
            deleted: fromJson.filter((x) => !fromFile.includes(x)), //fromJson - fromFile
            added: fromFile.filter((x) => !fromJson.includes(x)), //fromFile - fromJson
        };
    }
    get ingestInfo() {
        const logfile = this.job.dir + "/ingest.log";
        return fs.existsSync(logfile)
            ? (fs.readFileSync(logfile, "utf-8").split("\n").filter(Boolean).pop() ?? "")
            : "";
    }
    get order() {
        if (this._order === null) {
            this._order = PageOrder_1.default.fromJob(this.job);
        }
        return this._order;
    }
    set order(order) {
        this._order = order;
    }
    setOrderFromRaw(data) {
        this._order = PageOrder_1.default.fromRaw(data);
    }
    get documents() {
        if (this._documents === null) {
            this._documents = DocumentOrder_1.default.fromJob(this.job);
        }
        return this._documents;
    }
    set documents(documents) {
        this._documents = documents;
    }
    setDocumentsFromRaw(data) {
        this._documents = DocumentOrder_1.default.fromRaw(data);
    }
    get audio() {
        if (this._audio === null) {
            this._audio = AudioOrder_1.default.fromJob(this.job);
        }
        return this._audio;
    }
    set audio(order) {
        this._audio = order;
    }
    setAudioFromRaw(data) {
        this._audio = AudioOrder_1.default.fromRaw(data);
    }
    get video() {
        if (this._video === null) {
            this._video = VideoOrder_1.default.fromJob(this.job);
        }
        return this._video;
    }
    set video(order) {
        this._video = order;
    }
    setVideoFromRaw(data) {
        this._video = VideoOrder_1.default.fromRaw(data);
    }
    save() {
        fs.writeFileSync(this._filename, JSON.stringify(this.raw), "utf-8");
    }
    get status() {
        return {
            derivatives: this.derivativeStatus,
            minutes_since_upload: Math.floor((new Date().getTime() / 1000 - this.uploadTime) / 60),
            file_problems: this.fileProblems,
            published: this.raw.published,
            ingesting: fs.existsSync(this.ingestLockfile),
            documents: this.documents.list.length,
            audio: this.audio.list.length,
            video: this.video.list.length,
            ingest_info: this.ingestInfo,
        };
    }
}
exports.default = JobMetadata;
//# sourceMappingURL=JobMetadata.js.map