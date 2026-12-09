"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const QueueManager_1 = __importDefault(require("./QueueManager"));
const bullmq_1 = require("bullmq");
const BullMQ = __importStar(require("bullmq"));
const Config_1 = __importDefault(require("../models/Config"));
const SolrCache_1 = __importDefault(require("../services/SolrCache"));
let workerArgs;
function workerConstructor(...args) {
    workerArgs = args;
}
jest.mock("bullmq", () => {
    return {
        Queue: jest.fn(),
        Worker: jest.fn().mockImplementation(workerConstructor),
    };
});
bullmq_1.Queue.prototype.add = jest.fn();
bullmq_1.Queue.prototype.close = jest.fn();
bullmq_1.Queue.prototype.getJobs = jest.fn();
describe("QueueManager", () => {
    let queueManager;
    beforeEach(() => {
        Config_1.default.setInstance(new Config_1.default({}));
        queueManager = QueueManager_1.default.getInstance();
    });
    afterEach(() => {
        jest.clearAllMocks();
    });
    describe("buildDerivatives", () => {
        let addSpy;
        beforeEach(() => {
            addSpy = jest.spyOn(bullmq_1.Queue.prototype, "add").mockImplementation(jest.fn());
        });
        it("queues a job appropriately", async () => {
            await queueManager.buildDerivatives("foo");
            expect(addSpy).toHaveBeenCalledWith("derivatives", { dir: "foo" });
        });
    });
    describe("ingestJob", () => {
        let addSpy;
        let constructorSpy;
        beforeEach(() => {
            addSpy = jest.spyOn(bullmq_1.Queue.prototype, "add").mockImplementation(jest.fn());
            constructorSpy = jest.spyOn(BullMQ, "Queue");
        });
        it("queues a job appropriately with default configuration", async () => {
            await queueManager.ingestJob("foo");
            expect(addSpy).toHaveBeenCalledWith("ingest", { dir: "foo" });
            expect(constructorSpy).toHaveBeenCalledWith("vudl", { connection: {} });
        });
        it("supports non-default queue/connection configuration", async () => {
            const customQueueManager = new QueueManager_1.default(new Config_1.default({ queue: { connection: { foo: "bar" }, jobMap: { ingest: "vudl-foo" } } }), new SolrCache_1.default(false));
            await customQueueManager.ingestJob("foo");
            expect(addSpy).toHaveBeenCalledWith("ingest", { dir: "foo" });
            expect(constructorSpy).toHaveBeenCalledWith("vudl-foo", { connection: { foo: "bar" } });
        });
    });
    describe("generatePdf", () => {
        let addSpy;
        beforeEach(() => {
            addSpy = jest.spyOn(bullmq_1.Queue.prototype, "add").mockImplementation(jest.fn());
        });
        it("queues a job appropriately", async () => {
            await queueManager.generatePdf("foo");
            expect(addSpy).toHaveBeenCalledWith("generatepdf", { pid: "foo" });
        });
    });
    describe("getWorker", () => {
        it("will return a correctly configured worker", () => {
            const callback = jest.fn();
            queueManager.getWorker(callback);
            expect(workerArgs[0]).toEqual("vudl");
            expect(workerArgs[1]).toEqual(callback);
            expect(workerArgs[2]).toEqual({
                connection: Config_1.default.getInstance().redisConnectionSettings,
                lockDuration: 30000,
            });
        });
    });
    describe("hasPendingIndexJob", () => {
        it("will search the queue for duplicates when cache is disabled", async () => {
            const job = {
                name: "index",
                data: {
                    pid: "123",
                    action: "index",
                },
            };
            const jobs = [];
            jobs.push(job);
            const queue = new bullmq_1.Queue("foo");
            const getJobsSpy = jest.spyOn(queue, "getJobs").mockResolvedValue(jobs);
            expect(await queueManager.hasPendingIndexJob(queue, job.data)).toBeTruthy();
            expect(await queueManager.hasPendingIndexJob(queue, { pid: "nope", action: "maybe" })).toBeFalsy();
            expect(getJobsSpy).toHaveBeenCalled();
        });
        it("will use the cache when enabled", async () => {
            const cache = new SolrCache_1.default("/foo");
            const enabledSpy = jest.spyOn(cache, "isEnabled").mockReturnValue(true);
            const lockedSpy = jest.spyOn(cache, "isPidLocked").mockReturnValueOnce(true).mockReturnValueOnce(false);
            const cachedManager = new QueueManager_1.default(Config_1.default.getInstance(), cache);
            const queue = new bullmq_1.Queue("foo");
            const getJobsSpy = jest.spyOn(queue, "getJobs").mockImplementation(jest.fn());
            const jobData = { pid: "foo", action: "bar" };
            expect(await cachedManager.hasPendingIndexJob(queue, jobData)).toBeTruthy();
            expect(await cachedManager.hasPendingIndexJob(queue, jobData)).toBeFalsy();
            expect(getJobsSpy).not.toHaveBeenCalled();
            expect(enabledSpy).toHaveBeenCalledTimes(2);
            expect(lockedSpy).toHaveBeenCalledTimes(2);
            expect(lockedSpy).toHaveBeenCalledWith("foo", "bar");
        });
    });
    describe("performIndexOperation", () => {
        let addSpy;
        let purgeSpy;
        let lockSpy;
        beforeEach(() => {
            addSpy = jest.spyOn(bullmq_1.Queue.prototype, "add").mockImplementation(jest.fn());
            purgeSpy = jest.spyOn(SolrCache_1.default.prototype, "purgeFromCacheIfEnabled").mockImplementation(jest.fn());
            lockSpy = jest.spyOn(SolrCache_1.default.prototype, "lockPidIfEnabled").mockImplementation(jest.fn());
        });
        it("will not queue an index operation if it already exists (by default)", async () => {
            const consoleSpy = jest.spyOn(console, "log").mockImplementation(jest.fn());
            const pendingSpy = jest.spyOn(queueManager, "hasPendingIndexJob").mockReturnValue(true);
            await queueManager.performIndexOperation("123", "index");
            expect(pendingSpy).toHaveBeenCalledWith(null, { pid: "123", action: "index" });
            expect(addSpy).not.toHaveBeenCalled();
            expect(consoleSpy).toHaveBeenCalledTimes(1);
            expect(consoleSpy).toHaveBeenCalledWith("Skipping queue; 123 is already awaiting index.");
            expect(purgeSpy).not.toHaveBeenCalled();
            expect(lockSpy).not.toHaveBeenCalled();
        });
        it("will queue an index operation if it already exists if you force it", async () => {
            const pendingSpy = jest.spyOn(queueManager, "hasPendingIndexJob").mockReturnValue(true);
            await queueManager.performIndexOperation("123", "index", true);
            expect(pendingSpy).not.toHaveBeenCalled();
            expect(addSpy).toHaveBeenCalledWith("index", { pid: "123", action: "index" });
            expect(purgeSpy).toHaveBeenCalledWith("123");
            expect(lockSpy).toHaveBeenCalledWith("123", "index");
        });
        it("will queue an index operation if it is not a duplicate", async () => {
            const pendingSpy = jest.spyOn(queueManager, "hasPendingIndexJob").mockReturnValue(false);
            await queueManager.performIndexOperation("123", "index");
            expect(pendingSpy).toHaveBeenCalledWith(null, { pid: "123", action: "index" });
            expect(addSpy).toHaveBeenCalledWith("index", { pid: "123", action: "index" });
            expect(purgeSpy).toHaveBeenCalledWith("123");
            expect(lockSpy).toHaveBeenCalledWith("123", "index");
        });
        it("will not purge the queue for reindex_children operations", async () => {
            const pendingSpy = jest.spyOn(queueManager, "hasPendingIndexJob").mockReturnValue(false);
            await queueManager.performIndexOperation("123", "reindex_children");
            expect(pendingSpy).toHaveBeenCalledWith(null, { pid: "123", action: "reindex_children" });
            expect(addSpy).toHaveBeenCalledWith("index", { pid: "123", action: "reindex_children" });
            expect(purgeSpy).not.toHaveBeenCalled();
            expect(lockSpy).toHaveBeenCalledWith("123", "reindex_children");
        });
    });
    describe("sendNotification", () => {
        it("will pass along values as expected", () => {
            const spy = jest.spyOn(queueManager, "addToQueue").mockImplementation(jest.fn());
            queueManager.sendNotification("foo", "bar");
            expect(spy).toHaveBeenCalledWith("notify", { body: "foo", channel: "bar" });
        });
    });
    describe("performCacheReindexOperation", () => {
        it("will pass along values as expected", () => {
            const spy = jest.spyOn(queueManager, "addToQueue").mockImplementation(jest.fn());
            queueManager.performCacheReindexOperation("foo");
            expect(spy).toHaveBeenCalledWith("reindex", { file: "foo" });
        });
    });
    describe("queueMetadataOperation", () => {
        let jobs;
        let getJobsSpy;
        let addSpy;
        beforeEach(() => {
            jobs = [];
            getJobsSpy = jest.spyOn(bullmq_1.Queue.prototype, "getJobs").mockResolvedValue(jobs);
            addSpy = jest.spyOn(bullmq_1.Queue.prototype, "add").mockImplementation(jest.fn());
        });
        it("will not queue a metadata operation if it already exists (by default)", async () => {
            jobs.push({
                name: "metadata",
                data: {
                    pid: "123",
                    action: "add",
                },
            });
            const consoleSpy = jest.spyOn(console, "log").mockImplementation(jest.fn());
            await queueManager.queueMetadataOperation("123", "add");
            expect(addSpy).not.toHaveBeenCalled();
            expect(consoleSpy).toHaveBeenCalledTimes(1);
            expect(consoleSpy).toHaveBeenCalledWith("Skipping queue; 123 is already awaiting add.");
        });
        it("will queue a metadata operation if it already exists if you force it", async () => {
            jobs.push({
                name: "metadata",
                data: {
                    pid: "123",
                    action: "add",
                },
            });
            await queueManager.queueMetadataOperation("123", "add", true);
            expect(addSpy).toHaveBeenCalledWith("metadata", { pid: "123", action: "add" });
        });
        it("will queue a metadata operation", async () => {
            await queueManager.queueMetadataOperation("123", "add");
            expect(getJobsSpy).toHaveBeenCalledWith("wait");
            expect(addSpy).toHaveBeenCalledWith("metadata", { pid: "123", action: "add" });
        });
    });
    describe("getActiveIndexJobsForPid", () => {
        it("will return a filtered list of jobs", async () => {
            const jobs = [
                { data: { pid: "foo" } },
                { data: { pid: "bar" } },
                { data: { pid: "baz" } },
                { data: { pid: "foo" } },
            ];
            const getJobsSpy = jest.spyOn(bullmq_1.Queue.prototype, "getJobs").mockResolvedValue(jobs);
            const result = await queueManager.getActiveIndexJobsForPid("foo");
            expect(getJobsSpy).toHaveBeenCalledWith("active");
            expect(result.length).toEqual(2);
            expect(result[0].data.pid).toEqual("foo");
            expect(result[1].data.pid).toEqual("foo");
        });
    });
});
//# sourceMappingURL=QueueManager.test.js.map