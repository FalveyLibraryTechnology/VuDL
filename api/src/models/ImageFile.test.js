"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Config_1 = __importDefault(require("./Config"));
const ImageFile_1 = __importDefault(require("./ImageFile"));
const fs = require("fs");
// We don't want Sharp loading to interfere with the test suite (and we
// don't really want to do any image manipulation during testing).
jest.mock("sharp", () => {
    return {};
});
describe("Image", () => {
    let image;
    beforeEach(() => {
        image = new ImageFile_1.default("/foo/test1.tif", new Config_1.default({}));
    });
    it("should return the filename", () => {
        expect(image.filename).toEqual("/foo/test1.tif");
    });
    it("generates appropriate derivative paths", () => {
        const existsSpy = jest.spyOn(image, "makePathIfMissing").mockImplementation(jest.fn());
        expect(image.derivativePath("HUGE", "gif")).toEqual("/foo/test1/HUGE/test1.gif");
        expect(existsSpy).toHaveBeenCalledWith("/foo/test1/HUGE");
    });
    it("can delete all files associated with an image", () => {
        const existsSpy = jest.spyOn(fs, "existsSync").mockReturnValue(true);
        const truncateSpy = jest.spyOn(fs, "truncateSync").mockImplementation(jest.fn());
        const rmSpy = jest.spyOn(fs, "rmSync").mockImplementation(jest.fn());
        const makePathSpy = jest.spyOn(image, "makePathIfMissing").mockImplementation(jest.fn());
        image.delete();
        const expectedFiles = [
            "/foo/test1.tif",
            "/foo/test1/LARGE/test1.jpg",
            "/foo/test1/MEDIUM/test1.jpg",
            "/foo/test1/THUMBNAIL/test1.jpg",
            "/foo/test1/ocr/pngs/test1.png",
            "/foo/test1/OCR-DIRTY/test1.txt",
        ];
        expect(makePathSpy).toHaveBeenCalledTimes(5);
        expect(existsSpy).toHaveBeenCalledTimes(expectedFiles.length);
        expect(truncateSpy).toHaveBeenCalledTimes(expectedFiles.length);
        expect(rmSpy).toHaveBeenCalledTimes(expectedFiles.length);
        expectedFiles.forEach((file, i) => {
            expect(existsSpy).toHaveBeenNthCalledWith(i + 1, file);
            expect(truncateSpy).toHaveBeenNthCalledWith(i + 1, file, 0);
            expect(rmSpy).toHaveBeenNthCalledWith(i + 1, file);
        });
    });
});
//# sourceMappingURL=ImageFile.test.js.map