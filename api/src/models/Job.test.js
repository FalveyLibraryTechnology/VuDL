"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Config_1 = __importDefault(require("./Config"));
const Job_1 = __importDefault(require("./Job"));
const QueueManager_1 = __importDefault(require("../services/QueueManager"));
const SolrCache_1 = __importDefault(require("../services/SolrCache"));
jest.mock("./Config");
jest.mock("../services/QueueManager");
// We have an indirect dependency on ImageFile, but we don't really want
// to load it for the context of this test.
jest.mock("./ImageFile", () => {
    return {};
});
describe("Job", () => {
    let job;
    beforeEach(() => {
        const config = new Config_1.default({});
        job = new Job_1.default("test1", config, new QueueManager_1.default(config, new SolrCache_1.default(false)));
    });
    it("should return the name", () => {
        expect(job.name).toEqual("test1");
    });
});
//# sourceMappingURL=Job.test.js.map