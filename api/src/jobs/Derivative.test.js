"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Derivative_1 = __importDefault(require("./Derivative"));
const ImageFile_1 = __importDefault(require("../models/ImageFile"));
const Page_1 = __importDefault(require("../models/Page"));
const PageOrder_1 = __importDefault(require("../models/PageOrder"));
const fs = require("fs");
const Config_1 = __importDefault(require("../models/Config"));
jest.mock("fs");
describe("Derivative", () => {
    let derivative;
    beforeEach(() => {
        derivative = new Derivative_1.default();
    });
    describe("run", () => {
        let job;
        let consoleErrorSpy;
        let consoleLogSpy;
        beforeEach(() => {
            job = {
                data: {
                    dir: "/foo/bar",
                },
            };
            consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(jest.fn());
            consoleLogSpy = jest.spyOn(console, "log").mockImplementation(jest.fn());
        });
        afterEach(() => {
            jest.restoreAllMocks();
        });
        it("builds derivatives", async () => {
            const page = new Page_1.default("foo.tif", "label");
            const fromJobSpy = jest.spyOn(PageOrder_1.default, "fromJob").mockReturnValue(new PageOrder_1.default([page]));
            const image = new ImageFile_1.default("foo.tif", new Config_1.default({}));
            const imageDerivSpy = jest.spyOn(image, "derivative").mockResolvedValue("fake.jpg");
            const imageBuildSpy = jest.spyOn(ImageFile_1.default, "build").mockReturnValue(image);
            await derivative.run(job);
            expect(fromJobSpy).toHaveBeenCalledWith({ dir: "/foo/bar" });
            expect(imageBuildSpy).toHaveBeenCalledWith("/foo/bar/foo.tif");
            expect(imageDerivSpy).toHaveBeenCalledTimes(3);
            expect(imageDerivSpy).toHaveBeenCalledWith("THUMBNAIL");
            expect(imageDerivSpy).toHaveBeenCalledWith("MEDIUM");
            expect(imageDerivSpy).toHaveBeenCalledWith("LARGE");
            expect(fs.rmSync).toHaveBeenCalledWith("/foo/bar/derivatives.lock");
            expect(consoleLogSpy).toHaveBeenCalledWith(": build derivatives done");
            expect(consoleErrorSpy).not.toHaveBeenCalled();
        });
    });
});
//# sourceMappingURL=Derivative.test.js.map