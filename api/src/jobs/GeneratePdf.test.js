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
const GeneratePdf_1 = __importStar(require("./GeneratePdf"));
const fs = require("fs");
const http = require("needle");
const Config_1 = __importDefault(require("../models/Config"));
const FedoraDataCollector_1 = __importDefault(require("../services/FedoraDataCollector"));
const FedoraDataCollection_1 = __importDefault(require("../models/FedoraDataCollection"));
jest.mock("../models/FedoraObject");
jest.mock("needle");
jest.mock("tmp");
jest.mock("fs");
describe("PdfGenerator", () => {
    let generator;
    beforeEach(() => {
        Config_1.default.setInstance(new Config_1.default({ vufind_url: "http://foo" }));
        generator = GeneratePdf_1.PdfGenerator.build("test:123");
    });
    it("matches new object state to parent object state", async () => {
        const manifest = {
            items: [{ items: [{ items: [{ body: { id: "http://foo/bar.jpg" } }] }] }],
        };
        http.mockResolvedValueOnce({ statusCode: 200, body: JSON.stringify(manifest) });
        const fakePdf = "/path/to/foo.pdf";
        const generatePdfSpy = jest.spyOn(generator, "generatePdf").mockResolvedValue(fakePdf);
        const addPdfToPidSpy = jest.spyOn(generator, "addPdfToPid").mockImplementation(jest.fn());
        const fedoraObject = FedoraDataCollection_1.default.build("test:123");
        const getObjectSpy = jest
            .spyOn(FedoraDataCollector_1.default.getInstance(), "getObjectData")
            .mockResolvedValue(fedoraObject);
        await generator.run();
        expect(generatePdfSpy).toHaveBeenCalledWith(["http://foo/bar.jpg/full/full/0/default.jpg"]);
        expect(addPdfToPidSpy).toHaveBeenCalledWith(fakePdf, "Unknown");
        expect(getObjectSpy).toHaveBeenCalledWith("test:123");
        expect(fs.truncateSync).toHaveBeenCalledWith(fakePdf, 0);
        expect(fs.rmSync).toHaveBeenCalledWith(fakePdf);
    });
});
describe("GeneratePdf", () => {
    let generatePdf;
    beforeEach(() => {
        Config_1.default.setInstance(new Config_1.default({ vufind_url: "http://foo" }));
        generatePdf = new GeneratePdf_1.default();
    });
    describe("run", () => {
        let job;
        beforeEach(() => {
            job = {
                data: {
                    pid: "test:123",
                },
            };
        });
        afterEach(() => {
            jest.restoreAllMocks();
        });
        it("fails if manifest cannot be retrieved", async () => {
            http.mockResolvedValueOnce({ statusCode: 500 });
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(jest.fn());
            let thrown = null;
            try {
                await generatePdf.run(job);
            }
            catch (e) {
                thrown = e;
            }
            expect(http).toHaveBeenCalledWith("get", "http://foo/Item/test:123/Manifest");
            expect(consoleSpy).toHaveBeenCalledTimes(1);
            expect(consoleSpy).toHaveBeenCalledWith("Unexpected 500 status for http://foo/Item/test:123/Manifest");
            expect(thrown).not.toBeNull();
        });
        it("short-circuits if there is already a PDF", async () => {
            const manifest = {
                rendering: [{ format: "application/pdf" }],
            };
            http.mockResolvedValueOnce({ statusCode: 200, body: JSON.stringify(manifest) });
            const consoleSpy = jest.spyOn(console, "log").mockImplementation(jest.fn());
            await generatePdf.run(job);
            expect(http).toHaveBeenCalledWith("get", "http://foo/Item/test:123/Manifest");
            expect(consoleSpy).toHaveBeenCalledTimes(1);
            expect(consoleSpy).toHaveBeenCalledWith("test:123 already has a PDF; exiting early.");
        });
        it("short-circuits if there are no pages", async () => {
            const manifest = {};
            http.mockResolvedValueOnce({ statusCode: 200, body: JSON.stringify(manifest) });
            const consoleSpy = jest.spyOn(console, "log").mockImplementation(jest.fn());
            await generatePdf.run(job);
            expect(http).toHaveBeenCalledWith("get", "http://foo/Item/test:123/Manifest");
            expect(consoleSpy).toHaveBeenCalledTimes(1);
            expect(consoleSpy).toHaveBeenCalledWith("test:123 contains no images; exiting early.");
        });
    });
});
//# sourceMappingURL=GeneratePdf.test.js.map