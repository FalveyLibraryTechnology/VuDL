"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const glob = require("glob");
const Config_1 = __importDefault(require("./Config"));
const Job_1 = __importDefault(require("./Job"));
const AudioOrder_1 = __importDefault(require("./AudioOrder"));
jest.mock("../services/QueueManager");
describe("AudioOrder", () => {
    beforeEach(() => {
        Config_1.default.setInstance(new Config_1.default({}));
    });
    it("handles the Windows special case", () => {
        const globSpy = jest.spyOn(glob, "sync").mockReturnValue([]);
        const job = Job_1.default.build("c:/foo");
        AudioOrder_1.default.fromJob(job);
        expect(globSpy).toHaveBeenCalledWith("/foo/*.flac", { nocase: true, root: "c:/" });
    });
    it("can reconstitute itself from raw data", () => {
        const raw = [{ filename: "foo.flac" }];
        const list = AudioOrder_1.default.fromRaw(raw);
        expect(list.raw()).toEqual(raw);
    });
    it("can build a list from a directory listing", () => {
        const globSpy = jest.spyOn(glob, "sync").mockReturnValue(["a.flac", "b.flac"]);
        const job = Job_1.default.build("/foo");
        const list = AudioOrder_1.default.fromJob(job);
        expect(globSpy).toHaveBeenCalledWith("/foo/*.flac", { nocase: true });
        expect(list.raw()).toEqual([{ filename: "a.flac" }, { filename: "b.flac" }]);
    });
});
//# sourceMappingURL=AudioOrder.test.js.map