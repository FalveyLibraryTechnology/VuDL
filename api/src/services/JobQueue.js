"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Derivative_1 = __importDefault(require("../jobs/Derivative"));
const GeneratePdf_1 = __importDefault(require("../jobs/GeneratePdf"));
const Index_1 = __importDefault(require("../jobs/Index"));
const Ingest_1 = __importDefault(require("../jobs/Ingest"));
const Metadata_1 = __importDefault(require("../jobs/Metadata"));
const Notify_1 = __importDefault(require("../jobs/Notify"));
const QueueManager_1 = __importDefault(require("./QueueManager"));
const Reindex_1 = __importDefault(require("../jobs/Reindex"));
class JobQueue {
    workers = {};
    manager;
    queueManager;
    static instance;
    constructor(queueManager) {
        this.queueManager = queueManager;
    }
    static getInstance() {
        if (!JobQueue.instance) {
            JobQueue.instance = new JobQueue(QueueManager_1.default.getInstance());
        }
        return JobQueue.instance;
    }
    start(queueName = null) {
        this.workers.derivatives = new Derivative_1.default();
        this.workers.generatepdf = new GeneratePdf_1.default();
        this.workers.index = new Index_1.default();
        this.workers.ingest = new Ingest_1.default();
        this.workers.metadata = new Metadata_1.default();
        this.workers.notify = new Notify_1.default();
        this.workers.reindex = new Reindex_1.default();
        this.manager = this.queueManager.getWorker(async (job) => {
            console.log("JOB: " + job.name);
            if (typeof this.workers[job.name] === "undefined") {
                console.error("Unidentified job from queue: " + job.name);
                return;
            }
            return await this.workers[job.name].run(job);
        }, queueName);
        this.manager.on("failed", (job, error) => {
            console.error("Job failed; reason: " + error.message);
        });
        console.log("JobQueue started");
    }
}
exports.default = JobQueue;
//# sourceMappingURL=JobQueue.js.map