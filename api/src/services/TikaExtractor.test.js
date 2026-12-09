"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Config_1 = __importDefault(require("../models/Config"));
const TikaExtractor_1 = __importDefault(require("./TikaExtractor"));
const child_process_1 = require("child_process");
const fs = require("fs");
const tmp = require("tmp");
jest.mock("child_process", () => {
    return { execSync: jest.fn(() => "bar") };
});
describe("TikaExtractor", () => {
    afterEach(() => {
        jest.clearAllMocks();
    });
    it("makes an appropriate CLI call without config XML", () => {
        const extractor = new TikaExtractor_1.default(new Config_1.default({ tika_path: "/tika.jar" }));
        const filename = "foo";
        const fd = "fake.fd";
        jest.spyOn(tmp, "fileSync").mockReturnValue({ name: filename, fd });
        const writeSpy = jest.spyOn(fs, "writeSync").mockImplementation(jest.fn());
        const truncateSpy = jest.spyOn(fs, "truncateSync").mockImplementation(jest.fn());
        const deleteSpy = jest.spyOn(fs, "rmSync").mockImplementation(jest.fn());
        const buffer = Buffer.from("fake");
        expect(extractor.extractText(buffer)).toEqual("bar");
        expect(writeSpy).toHaveBeenCalledTimes(1);
        expect(writeSpy).toHaveBeenCalledWith(fd, buffer);
        expect(truncateSpy).toHaveBeenCalledTimes(1);
        expect(truncateSpy).toHaveBeenCalledWith(filename, 0);
        expect(deleteSpy).toHaveBeenCalledTimes(1);
        expect(deleteSpy).toHaveBeenCalledWith(filename);
        expect(child_process_1.execSync).toHaveBeenCalledTimes(1);
        expect(child_process_1.execSync).toHaveBeenCalledWith("java -jar /tika.jar --text -eUTF8 foo", { maxBuffer: Infinity });
    });
    it("makes an appropriate CLI call with config XML", () => {
        const extractor = new TikaExtractor_1.default(new Config_1.default({ tika_path: "/tika.jar", tika_config_file: "/foo.xml" }));
        const filename = "foo";
        const fd = "fake.fd";
        jest.spyOn(tmp, "fileSync").mockReturnValue({ name: filename, fd });
        const writeSpy = jest.spyOn(fs, "writeSync").mockImplementation(jest.fn());
        const truncateSpy = jest.spyOn(fs, "truncateSync").mockImplementation(jest.fn());
        const deleteSpy = jest.spyOn(fs, "rmSync").mockImplementation(jest.fn());
        const buffer = Buffer.from("fake");
        expect(extractor.extractText(buffer)).toEqual("bar");
        expect(writeSpy).toHaveBeenCalledTimes(1);
        expect(writeSpy).toHaveBeenCalledWith(fd, buffer);
        expect(truncateSpy).toHaveBeenCalledTimes(1);
        expect(truncateSpy).toHaveBeenCalledWith(filename, 0);
        expect(deleteSpy).toHaveBeenCalledTimes(1);
        expect(deleteSpy).toHaveBeenCalledWith(filename);
        expect(child_process_1.execSync).toHaveBeenCalledTimes(1);
        expect(child_process_1.execSync).toHaveBeenCalledWith("java -jar /tika.jar --text -eUTF8 --config=/foo.xml foo", {
            maxBuffer: Infinity,
        });
    });
});
//# sourceMappingURL=TikaExtractor.test.js.map