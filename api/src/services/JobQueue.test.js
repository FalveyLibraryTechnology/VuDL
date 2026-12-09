"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const JobQueue_1 = __importDefault(require("./JobQueue"));
const QueueManager_1 = __importDefault(require("./QueueManager"));
const mockDerivative = {
    run: jest.fn(),
};
jest.mock("../jobs/Derivative", () => {
    return { __esModule: true, default: jest.fn().mockImplementation(() => mockDerivative) };
});
jest.mock("../jobs/GeneratePdf", () => {
    return { __esModule: true, default: jest.fn() };
});
jest.mock("../jobs/Index", () => {
    return { __esModule: true, default: jest.fn() };
});
jest.mock("../jobs/Ingest", () => {
    return { __esModule: true, default: jest.fn() };
});
jest.mock("../jobs/Metadata", () => {
    return { __esModule: true, default: jest.fn() };
});
describe("JobQueue", () => {
    let manager;
    let queue;
    let getWorkerMock, workerCallback, onEventName, onCallback;
    let logSpy;
    beforeEach(() => {
        getWorkerMock = jest.fn();
        manager = {
            getWorker: getWorkerMock,
        };
        QueueManager_1.default.setInstance(manager);
        queue = JobQueue_1.default.getInstance();
        const worker = {
            on: jest.fn(),
        };
        getWorkerMock.mockImplementation((callback) => {
            workerCallback = callback;
            return worker;
        });
        worker.on.mockImplementation((eventName, callback) => {
            onEventName = eventName;
            onCallback = callback;
        });
        logSpy = jest.spyOn(console, "log").mockImplementation(jest.fn());
    });
    it("starts up a worker appropriately", () => {
        queue.start();
        expect(logSpy).toHaveBeenCalledWith("JobQueue started");
    });
    it("creates an appropriate error callback", () => {
        const errorSpy = jest.spyOn(console, "error").mockImplementation(jest.fn());
        onCallback({}, new Error("foo"), "prev");
        expect(errorSpy).toHaveBeenCalledWith("Job failed; reason: foo");
        expect(onEventName).toEqual("failed");
    });
    it("handles unexpected job names appropriately", () => {
        const errorSpy = jest.spyOn(console, "error").mockImplementation(jest.fn());
        workerCallback({ name: "unknown" });
        expect(logSpy).toHaveBeenCalledWith("JOB: unknown");
        expect(errorSpy).toHaveBeenCalledWith("Unidentified job from queue: unknown");
    });
    it("routes jobs to appropriate workers", () => {
        const job = { name: "derivatives" };
        workerCallback(job);
        expect(logSpy).toHaveBeenCalledWith("JOB: derivatives");
        expect(mockDerivative.run).toHaveBeenCalledWith(job);
    });
});
//# sourceMappingURL=JobQueue.test.js.map