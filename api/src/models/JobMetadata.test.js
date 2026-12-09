"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs = require("fs");
const Config_1 = __importDefault(require("./Config"));
const Job_1 = __importDefault(require("./Job"));
const JobMetadata_1 = __importDefault(require("./JobMetadata"));
const PageOrder_1 = __importDefault(require("./PageOrder"));
const QueueManager_1 = __importDefault(require("../services/QueueManager"));
const SolrCache_1 = __importDefault(require("../services/SolrCache"));
const VideoOrder_1 = __importDefault(require("./VideoOrder"));
jest.mock("./Config");
jest.mock("../services/QueueManager");
// We have an indirect dependency on ImageFile, but we don't really want
// to load it for the context of this test.
jest.mock("./ImageFile", () => {
    return {};
});
describe("JobMetadata", () => {
    let config;
    let job;
    let jobMetadata;
    beforeEach(() => {
        config = new Config_1.default({});
        job = new Job_1.default("test1", config, new QueueManager_1.default(config, new SolrCache_1.default(false)));
        jobMetadata = new JobMetadata_1.default(job);
    });
    afterEach(() => {
        jest.restoreAllMocks();
    });
    describe("dublinCore", () => {
        it("provides Dublin Core when it exists", () => {
            const filename = "test1/dc.xml";
            const existsSpy = jest.spyOn(fs, "existsSync").mockReturnValue(true);
            const readSpy = jest.spyOn(fs, "readFileSync").mockReturnValue(Buffer.from("foo"));
            expect(jobMetadata.dublinCore).toEqual("foo");
            expect(existsSpy).toHaveBeenCalledWith(filename);
            expect(readSpy).toHaveBeenCalledWith(filename);
        });
    });
    describe("fileProblems", () => {
        it("detects file problems correctly", () => {
            jobMetadata.order = PageOrder_1.default.fromRaw([
                { filename: "foo.jpg", label: "1" },
                { filename: "bar.jpg", label: "2" },
            ]);
            const mockedFileOrder = PageOrder_1.default.fromRaw([
                { filename: "baz.jpg", label: "3" },
                { filename: "bar.jpg", label: "2" },
            ]);
            const fromJobSpy = jest.spyOn(PageOrder_1.default, "fromJob").mockReturnValue(mockedFileOrder);
            expect(jobMetadata.fileProblems).toEqual({ deleted: ["foo.jpg"], added: ["baz.jpg"] });
            expect(fromJobSpy).toHaveBeenCalledWith(jobMetadata.job);
        });
    });
    describe("uploadTime", () => {
        it("provides the most recent file update time from a job", () => {
            jobMetadata.order = PageOrder_1.default.fromRaw([
                { filename: "foo.jpg", label: "1" },
                { filename: "bar.jpg", label: "2" },
            ]);
            const oldDate = new Date("2020-01-01T00:00:00");
            const newDate = new Date("2022-01-01T00:00:00");
            const statSpy = jest
                .spyOn(fs, "statSync")
                .mockReturnValueOnce({ mtime: oldDate })
                .mockReturnValueOnce({ mtime: newDate });
            expect(jobMetadata.uploadTime).toEqual(newDate.getTime() / 1000);
            expect(statSpy).toHaveBeenCalledTimes(2);
            expect(statSpy).toHaveBeenCalledWith("test1/foo.jpg");
            expect(statSpy).toHaveBeenCalledWith("test1/bar.jpg");
        });
        it("ignores exceptions when detecting the most recent file update time from a job", () => {
            jobMetadata.order = PageOrder_1.default.fromRaw([
                { filename: "foo.jpg", label: "1" },
                { filename: "bar.jpg", label: "2" },
            ]);
            const newDate = new Date("2022-01-01T00:00:00");
            const kaboom = new Error("kaboom");
            const errorSpy = jest.spyOn(console, "error").mockImplementation(jest.fn());
            const statSpy = jest
                .spyOn(fs, "statSync")
                .mockImplementationOnce(() => {
                throw kaboom;
            })
                .mockReturnValueOnce({ mtime: newDate });
            expect(jobMetadata.uploadTime).toEqual(newDate.getTime() / 1000);
            expect(statSpy).toHaveBeenCalledTimes(2);
            expect(statSpy).toHaveBeenCalledWith("test1/foo.jpg");
            expect(statSpy).toHaveBeenCalledWith("test1/bar.jpg");
            expect(errorSpy).toHaveBeenCalledWith(kaboom);
        });
        it("provides the directory update time from a job with no files", () => {
            jobMetadata.order = PageOrder_1.default.fromRaw([]);
            const newDate = new Date("2022-01-01T00:00:00");
            const statSpy = jest.spyOn(fs, "statSync").mockReturnValueOnce({ mtime: newDate });
            expect(jobMetadata.uploadTime).toEqual(newDate.getTime() / 1000);
            expect(statSpy).toHaveBeenCalledTimes(1);
            expect(statSpy).toHaveBeenCalledWith("test1");
        });
    });
    describe("video", () => {
        it("automatically creates a video order as needed", () => {
            expect(jobMetadata.video.raw()).toEqual([]);
        });
        it("allows setting of a video list", () => {
            const video = new VideoOrder_1.default([]);
            jobMetadata.video = video;
            expect(jobMetadata.video).toEqual(video);
        });
        it("allows setting of a video list from raw data", () => {
            const video = [{ filename: "a.avi" }];
            jobMetadata.setVideoFromRaw(video);
            expect(jobMetadata.video.raw()).toEqual(video);
        });
    });
});
//# sourceMappingURL=JobMetadata.test.js.map