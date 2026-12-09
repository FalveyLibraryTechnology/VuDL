"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const AudioFile_1 = __importDefault(require("./AudioFile"));
const Config_1 = __importDefault(require("./Config"));
describe("Audio", () => {
    let audio;
    beforeEach(() => {
        audio = new AudioFile_1.default("test1.flac", "/test2", new Config_1.default({}));
    });
    it("should return the filename", () => {
        expect(audio.filename).toEqual("test1.flac");
    });
    it("generates appropriate derivative paths", () => {
        expect(audio.derivativePath("ogg")).toEqual("/test2/test1.ogg");
    });
});
//# sourceMappingURL=AudioFile.test.js.map