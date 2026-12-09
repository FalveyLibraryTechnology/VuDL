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
const FedoraObject_1 = require("./FedoraObject");
const Fedora_1 = require("../services/Fedora");
const FedoraDataCollector_1 = __importDefault(require("../services/FedoraDataCollector"));
const FedoraDataCollection_1 = __importDefault(require("./FedoraDataCollection"));
const fs = __importStar(require("fs"));
const Config_1 = __importDefault(require("../models/Config"));
const SolrCache_1 = __importDefault(require("../services/SolrCache"));
jest.mock("fs");
describe("FedoraObject", () => {
    let fedoraObject;
    let pid;
    let buffer;
    let filename;
    let stream;
    let mimeType;
    beforeEach(() => {
        buffer = "my-fake-file-contents";
        pid = "testPid";
        filename = "test1";
        stream = "test2";
        mimeType = "test3";
        jest.spyOn(fs, "readFileSync").mockReturnValue(buffer);
        Config_1.default.setInstance(new Config_1.default({}));
        fedoraObject = FedoraObject_1.FedoraObject.build(pid);
    });
    afterEach(() => {
        jest.clearAllMocks();
    });
    describe("addMasterMetadataDatastream", () => {
        it("calls FITS and saves the results to a datastream", async () => {
            const fakeFilename = "/tmp/foo";
            const fakeXml = "<foo />";
            const fitsSpy = jest.spyOn(fedoraObject, "fitsMasterMetadata").mockReturnValue(fakeXml);
            const saveSpy = jest.spyOn(fedoraObject, "addDatastream").mockResolvedValue();
            await fedoraObject.addMasterMetadataDatastream(fakeFilename);
            expect(fitsSpy).toHaveBeenCalledWith(fakeFilename);
            const expectedParams = {
                mimeType: "text/xml",
                logMessage: "Initial Ingest addDatastream - MASTER-MD",
            };
            expect(saveSpy).toHaveBeenCalledWith("MASTER-MD", expectedParams, fakeXml, [201, 204]);
        });
    });
    describe("modifyLicense", () => {
        it("adds a datastream for a license", async () => {
            const config = new Config_1.default({
                licenses: {
                    licenseKey1: {
                        uri: "license1Url",
                    },
                },
            });
            const fedora = new Fedora_1.Fedora(config, new SolrCache_1.default(false));
            fedoraObject = new FedoraObject_1.FedoraObject(pid, config, fedora, FedoraDataCollector_1.default.getInstance());
            const spy = jest.spyOn(fedoraObject, "addDatastreamFromStringOrBuffer").mockImplementation(jest.fn());
            await fedoraObject.modifyLicense(stream, "licenseKey1");
            expect(spy).toHaveBeenCalledWith(expect.stringContaining("license1Url"), stream, "text/xml", [201, 204]);
        });
    });
    describe("modifyAgents", () => {
        let agents;
        let dates;
        beforeEach(() => {
            dates = {
                createDate: "test",
                modifiedDate: "test",
            };
            agents = [
                {
                    role: "test1",
                    type: "test2",
                    name: "test3",
                    notes: ["test4"],
                },
            ];
        });
        test.each([
            ["zero", [], ""],
            ["one", ["test4"], "<METS:note>test4</METS:note>"],
            [
                "multiple",
                ["test4", "test5", "test6"],
                "<METS:note>test4</METS:note><METS:note>test5</METS:note><METS:note>test6</METS:note>",
            ],
            ["doubleQuotes", [`""`], "<METS:note>&quot;&quot;</METS:note>"],
        ])("adds a datastream for an agent with %s notes", async (numString, testInput, notesXml) => {
            const config = new Config_1.default({});
            const fedora = new Fedora_1.Fedora(config, new SolrCache_1.default(false));
            fedoraObject = new FedoraObject_1.FedoraObject(pid, config, fedora, FedoraDataCollector_1.default.getInstance());
            const spy = jest.spyOn(fedoraObject, "addDatastreamFromStringOrBuffer").mockImplementation(jest.fn());
            agents[0].notes = testInput;
            const expectedXml = `<METS:agent ROLE="test1" TYPE="test2">` + `<METS:name>test3</METS:name>${notesXml}</METS:agent>`;
            await fedoraObject.modifyAgents(stream, agents, dates);
            expect(spy).toHaveBeenCalledWith(expect.stringContaining(expectedXml.trim()), stream, "text/xml", [201, 204]);
        });
    });
    describe("addRelationship", () => {
        it("proxies a call to the fedora service", () => {
            const fedora = Fedora_1.Fedora.getInstance();
            const spy = jest.spyOn(fedora, "addRelationship").mockImplementation(jest.fn());
            fedoraObject = FedoraObject_1.FedoraObject.build(pid);
            fedoraObject.addRelationship("subject", "predicate", "object", true);
            expect(spy).toHaveBeenCalledTimes(1);
            expect(spy).toHaveBeenCalledWith(pid, "subject", "predicate", "object", true);
        });
    });
    describe("addParentRelationship", () => {
        it("proxies a call to the fedora service", () => {
            const fedora = Fedora_1.Fedora.getInstance();
            const spy = jest.spyOn(fedora, "addRelationship").mockImplementation(jest.fn());
            fedoraObject = FedoraObject_1.FedoraObject.build(pid);
            fedoraObject.addParentRelationship("foo:999");
            expect(spy).toHaveBeenCalledTimes(1);
            expect(spy).toHaveBeenCalledWith(pid, "info:fedora/" + pid, "info:fedora/fedora-system:def/relations-external#isMemberOf", "info:fedora/foo:999", false);
        });
    });
    describe("getSortOn", () => {
        it("defaults to title", async () => {
            const fedora = Fedora_1.Fedora.getInstance();
            jest.spyOn(fedora, "getDublinCore").mockResolvedValue(null);
            jest.spyOn(fedora, "getRdf").mockResolvedValue("<rdf />");
            fedoraObject = FedoraObject_1.FedoraObject.build(pid);
            expect(await fedoraObject.getSortOn()).toEqual("title");
        });
        it("uses the data collector to obtain sort data", async () => {
            const collector = FedoraDataCollector_1.default.getInstance();
            const collection = FedoraDataCollection_1.default.build(pid, {}, { sortOn: ["custom"] });
            const collectorSpy = jest.spyOn(collector, "getObjectData").mockResolvedValue(collection);
            fedoraObject = FedoraObject_1.FedoraObject.build(pid);
            expect(await fedoraObject.getSortOn()).toEqual("custom");
            expect(collectorSpy).toHaveBeenCalledTimes(1);
            expect(collectorSpy).toHaveBeenCalledWith(pid);
        });
    });
    describe("updateDatastreamFromFile", () => {
        let addDatastreamFromStringOrBufferSpy;
        it("updates datastream and tracks status 201 and 204", async () => {
            addDatastreamFromStringOrBufferSpy = jest.spyOn(fedoraObject, "addDatastreamFromStringOrBuffer");
            addDatastreamFromStringOrBufferSpy.mockResolvedValue({});
            await fedoraObject.updateDatastreamFromFile(filename, stream, mimeType);
            expect(fs.readFileSync).toHaveBeenCalledWith(filename);
            expect(addDatastreamFromStringOrBufferSpy).toHaveBeenCalledWith(buffer, stream, mimeType, [201, 204]);
        });
    });
    describe("getDatastreamMetadata", () => {
        let getRdfSpy;
        it("gets the datastream metadata", async () => {
            getRdfSpy = jest.spyOn(Fedora_1.Fedora.getInstance(), "getRdf").mockResolvedValue("test");
            const metadata = await fedoraObject.getDatastreamMetadata(stream);
            expect(metadata).toEqual("test");
            expect(getRdfSpy).toHaveBeenCalledWith(`${pid}/${stream}/fcr:metadata`);
        });
    });
    describe("deleteDatastream", () => {
        let deleteDatastreamSpy;
        let deleteDatastreamTombstoneSpy;
        it("deletes datastream and tombstone", async () => {
            deleteDatastreamSpy = jest.spyOn(Fedora_1.Fedora.getInstance(), "deleteDatastream").mockImplementation(jest.fn());
            deleteDatastreamTombstoneSpy = jest
                .spyOn(Fedora_1.Fedora.getInstance(), "deleteDatastreamTombstone")
                .mockImplementation(jest.fn());
            await fedoraObject.deleteDatastream(stream);
            expect(deleteDatastreamSpy).toHaveBeenCalledWith(pid, stream);
            expect(deleteDatastreamTombstoneSpy).toHaveBeenCalledWith(pid, stream);
        });
    });
    describe("deleteDatastreamTombstone", () => {
        let deleteDatastreamTombstoneSpy;
        it("deletes tombstone", async () => {
            deleteDatastreamTombstoneSpy = jest
                .spyOn(Fedora_1.Fedora.getInstance(), "deleteDatastreamTombstone")
                .mockImplementation(jest.fn());
            await fedoraObject.deleteDatastreamTombstone(stream);
            expect(deleteDatastreamTombstoneSpy).toHaveBeenCalledWith(pid, stream);
        });
    });
    describe("putDatastream", () => {
        let putDatastreamSpy;
        beforeEach(() => {
            putDatastreamSpy = jest.spyOn(Fedora_1.Fedora.getInstance(), "putDatastream").mockImplementation(jest.fn());
        });
        it("proxies the Fedora service", async () => {
            const params = { mimeType: "foo/bar" };
            const expectedStatus = [204];
            await fedoraObject.putDatastream("foo", params, "data", expectedStatus);
            expect(putDatastreamSpy).toHaveBeenCalledWith(pid, "foo", "foo/bar", expectedStatus, "data");
        });
        it("logs messages", async () => {
            const logSpy = jest.spyOn(fedoraObject, "log").mockImplementation(jest.fn());
            const params = { mimeType: "foo/bar", logMessage: "log" };
            const expectedStatus = [204];
            await fedoraObject.putDatastream("foo", params, "data", expectedStatus);
            expect(logSpy).toHaveBeenCalledWith("log");
        });
        it("does not support dsLabel or dsState parameters", async () => {
            const params = { dsLabel: "foo", dsState: "bar" };
            await expect(async () => {
                await fedoraObject.putDatastream("foo", params, "bar", [200]);
            }).rejects.toThrow("Unsupported parameter(s) passed to putDatastream()");
        });
    });
    describe("createOrModifyDatastream", () => {
        it("proxies putDatastream with appropriate status expectations", async () => {
            const putSpy = jest.spyOn(fedoraObject, "putDatastream").mockImplementation(jest.fn());
            await fedoraObject.createOrModifyDatastream("foo", { mimeType: "bar" }, "baz");
            expect(putSpy).toHaveBeenCalledWith("foo", { mimeType: "bar" }, "baz", [201, 204]);
        });
    });
    describe("modifyDatastream", () => {
        it("proxies putDatastream with appropriate status expectations", async () => {
            const putSpy = jest.spyOn(fedoraObject, "putDatastream").mockImplementation(jest.fn());
            await fedoraObject.modifyDatastream("foo", { mimeType: "bar" }, "baz");
            expect(putSpy).toHaveBeenCalledWith("foo", { mimeType: "bar" }, "baz", [204]);
        });
    });
});
//# sourceMappingURL=FedoraObject.test.js.map