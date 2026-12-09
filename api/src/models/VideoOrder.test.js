"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const glob = require("glob");
const Config_1 = __importDefault(require("./Config"));
const Job_1 = __importDefault(require("./Job"));
const VideoOrder_1 = __importDefault(require("./VideoOrder"));
jest.mock("../services/QueueManager");
describe("VideoOrder", () => {
    beforeEach(() => {
        Config_1.default.setInstance(new Config_1.default({}));
    });
    it("handles the Windows special case", () => {
        const globSpy = jest.spyOn(glob, "sync").mockReturnValue([]);
        const job = Job_1.default.build("c:/foo");
        VideoOrder_1.default.fromJob(job);
        expect(globSpy).toHaveBeenCalledWith("/foo/*.{avi,mkv,mov,mp4}", { nocase: true, root: "c:/" });
    });
    it("can reconstitute itself from raw data", () => {
        const raw = [{ filename: "foo.avi" }];
        const list = VideoOrder_1.default.fromRaw(raw);
        expect(list.raw()).toEqual(raw);
    });
    it("prioritizes file extensions appropriately", () => {
        const globSpy = jest
            .spyOn(glob, "sync")
            .mockReturnValue(["a.avi", "b.mp4", "c.avi", "c.mp4", "d.mp4", "d.avi", "e.mkv", "e.avi", "e.mp4"]);
        const job = Job_1.default.build("/foo");
        const list = VideoOrder_1.default.fromJob(job);
        expect(globSpy).toHaveBeenCalledWith("/foo/*.{avi,mkv,mov,mp4}", { nocase: true });
        expect(list.raw()).toEqual([
            { filename: "a.avi" }, // only option
            { filename: "b.mp4" }, // only option
            { filename: "c.avi" }, // best option (1st in list)
            { filename: "d.avi" }, // best option (2nd in list)
            { filename: "e.mkv" }, // best option (out of three options)
        ]);
    });
});
//# sourceMappingURL=VideoOrder.test.js.map