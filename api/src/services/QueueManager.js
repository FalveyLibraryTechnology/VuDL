"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bullmq_1 = require("bullmq");
const Config_1 = __importDefault(require("../models/Config"));
const SolrCache_1 = __importDefault(require("./SolrCache"));
class QueueManager {
    static instance;
    config;
    cache;
    constructor(config, cache) {
        this.config = config;
        this.cache = cache;
    }
    static getInstance() {
        if (!QueueManager.instance) {
            QueueManager.instance = new QueueManager(Config_1.default.getInstance(), SolrCache_1.default.getInstance());
        }
        return QueueManager.instance;
    }
    static setInstance(manager) {
        QueueManager.instance = manager;
    }
    get queueBaseOptions() {
        return {
            connection: this.config.redisConnectionSettings,
        };
    }
    getQueue(queueName = "") {
        return new bullmq_1.Queue(queueName || this.config.redisDefaultQueueName, this.queueBaseOptions);
    }
    getWorker(callback, queueName = "") {
        const options = this.queueBaseOptions;
        options.lockDuration = this.config.redisLockDuration;
        return new bullmq_1.Worker(queueName || this.config.redisDefaultQueueName, callback, options);
    }
    getQueueNameForJob(jobName) {
        return this.config.redisQueueJobMap[jobName] ?? this.config.redisDefaultQueueName;
    }
    async addToQueue(jobName, data) {
        const q = this.getQueue(this.getQueueNameForJob(jobName));
        await q.add(jobName, data);
        q.close();
    }
    async buildDerivatives(dir) {
        return await this.addToQueue("derivatives", { dir });
    }
    async generatePdf(pid) {
        return await this.addToQueue("generatepdf", { pid });
    }
    async ingestJob(dir) {
        return await this.addToQueue("ingest", { dir });
    }
    async sendNotification(body, channel = "") {
        return await this.addToQueue("notify", { body, channel });
    }
    async performCacheReindexOperation(file) {
        return await this.addToQueue("reindex", { file });
    }
    /**
     * Check whether an index job is currently pending in the queue
     *
     * @param overrideQueue Set to null to retrieve the index queue automatically; set explicitly for testing purposes
     * @param queueJob      Job to search for in queue
     */
    async hasPendingIndexJob(overrideQueue, queueJob) {
        if (this.cache.isEnabled()) {
            return this.cache.isPidLocked(queueJob.pid, queueJob.action);
        }
        const q = overrideQueue ?? this.getQueue(this.getQueueNameForJob("index"));
        const jobs = await q.getJobs("wait");
        const result = this.isAlreadyAwaitingAction(jobs, "index", queueJob);
        q.close();
        return result;
    }
    async performIndexOperation(pid, action, force = false) {
        // Fedora often fires many change events about the same object in rapid succession;
        // we don't want to index more times than we have to, so let's not re-queue anything
        // that is already awaiting indexing.
        const queueJob = { pid, action };
        if (!force && (await this.hasPendingIndexJob(null, queueJob))) {
            console.log(`Skipping queue; ${pid} is already awaiting ${action}.`);
            return;
        }
        else {
            // Clear the cache for the pid that needs to be reindexed; we don't want to read an
            // outdated version while updates are pending. Note that reindex_children is a
            // special case, since it does not directly modify the specified pid and should not
            // trigger a cache purge!
            if (action !== "reindex_children") {
                this.cache.purgeFromCacheIfEnabled(pid);
            }
            this.cache.lockPidIfEnabled(pid, action);
            const q = this.getQueue(this.getQueueNameForJob("index"));
            await q.add("index", queueJob);
            q.close();
        }
    }
    isAlreadyAwaitingAction(jobs, name, { pid, action }) {
        const matchingJob = jobs.find((job) => {
            return job.name === name && job.data.pid === pid;
        });
        return matchingJob ? matchingJob?.data?.action === action : false;
    }
    async getActiveIndexJobsForPid(pid) {
        const q = this.getQueue(this.getQueueNameForJob("index"));
        const result = (await q.getJobs("active")).filter((job) => job.data.pid === pid);
        q.close();
        return result;
    }
    async queueMetadataOperation(pid, action, force = false) {
        const q = this.getQueue(this.getQueueNameForJob("metadata"));
        const jobs = await q.getJobs("wait");
        const queueJob = { pid, action };
        if (!force && this.isAlreadyAwaitingAction(jobs, "metadata", queueJob)) {
            console.log(`Skipping queue; ${pid} is already awaiting ${action}.`);
        }
        else {
            await q.add("metadata", queueJob);
        }
        q.close();
    }
}
exports.default = QueueManager;
//# sourceMappingURL=QueueManager.js.map