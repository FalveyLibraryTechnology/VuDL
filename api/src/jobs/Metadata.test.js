"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Metadata_1 = __importDefault(require("./Metadata"));
const FedoraObject_1 = require("../models/FedoraObject");
jest.mock("../models/FedoraObject");
jest.mock("../models/Config");
jest.mock("tmp");
jest.mock("fs");
describe("Metadata", () => {
    let metadata;
    beforeEach(() => {
        metadata = new Metadata_1.default();
    });
    describe("run", () => {
        let job;
        let fedoraObject;
        let contentFile;
        beforeEach(() => {
            contentFile = "test1";
            fedoraObject = {
                addMasterMetadataDatastream: jest.fn(),
                downloadDatastreamToTempFile: jest.fn(),
            };
            job = {
                data: {
                    pid: 123,
                },
            };
            jest.spyOn(FedoraObject_1.FedoraObject, "build").mockReturnValue(fedoraObject);
        });
        afterEach(() => {
            jest.restoreAllMocks();
        });
        it("adds a master data stream", async () => {
            fedoraObject.downloadDatastreamToTempFile.mockResolvedValue(contentFile);
            const consoleSpy = jest.spyOn(console, "log").mockImplementation(jest.fn());
            await metadata.run(job);
            expect(consoleSpy).toHaveBeenCalledTimes(1);
            expect(consoleSpy).toHaveBeenCalledWith("Adding metadata...", { pid: 123 });
            expect(fedoraObject.addMasterMetadataDatastream).toHaveBeenCalledWith(contentFile);
        });
    });
});
//# sourceMappingURL=Metadata.test.js.map