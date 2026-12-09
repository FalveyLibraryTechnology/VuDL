"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Config_1 = __importDefault(require("../models/Config"));
const Notify_1 = __importDefault(require("./Notify"));
function mockRequests(notify, res = {}) {
    return jest.spyOn(notify, "_request").mockResolvedValue(Object.assign({ statusCode: 200, body: "n/a" }, res));
}
describe("Notify", () => {
    let notify;
    beforeEach(() => {
        notify = new Notify_1.default();
    });
    afterEach(() => {
        jest.restoreAllMocks();
    });
    describe("bad config", () => {
        it("unavailable method", () => {
            const badMethod = "messenger pigeon";
            Config_1.default.setInstance(new Config_1.default({
                notify: {
                    method: badMethod,
                },
            }));
            const job = { data: { body: "coo" } };
            expect(async () => await notify.run(job)).rejects.toThrow(`Notify: invalid method '${badMethod}'`);
        });
    });
    describe("ntfy", () => {
        const testChannel = "test-default";
        beforeEach(() => {
            Config_1.default.setInstance(new Config_1.default({
                notify: {
                    method: "ntfy",
                    ntfy_defaultChannel: testChannel,
                },
            }));
        });
        describe("run", () => {
            it("handles message only", async () => {
                const requestSpy = mockRequests(notify);
                const job = { data: { body: "hello" } };
                notify.run(job);
                expect(requestSpy).toHaveBeenCalledWith(testChannel, "hello");
            });
            it("handles optional channel", async () => {
                const requestSpy = mockRequests(notify);
                const job = { data: { body: "hello", channel: "world" } };
                notify.run(job);
                expect(requestSpy).toHaveBeenCalledWith("world", "hello");
            });
        });
        describe("errors", () => {
            it("throws on no body", () => {
                const job = { data: {} };
                expect(async () => await notify.run(job)).rejects.toThrow("Notify: no body specified");
            });
        });
    });
});
//# sourceMappingURL=Notify.test.js.map