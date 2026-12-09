"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Authentication_1 = __importDefault(require("./Authentication"));
const Config_1 = __importDefault(require("../models/Config"));
const crypto = require("crypto");
describe("Authentication", () => {
    beforeEach(() => {
        Config_1.default.setInstance(new Config_1.default({
            Authentication: {
                salt: "my-salt-value",
            },
        }));
    });
    afterEach(() => {
        jest.restoreAllMocks();
    });
    it("hashes passwords correctly", () => {
        const fakeHash = { update: jest.fn(), digest: jest.fn() };
        const createSpy = jest.spyOn(crypto, "createHash").mockReturnValue(fakeHash);
        const auth = Authentication_1.default.getInstance();
        const updateSpy = jest.spyOn(fakeHash, "update");
        const digestSpy = jest.spyOn(fakeHash, "digest").mockReturnValue("fakeHash");
        const hash = auth.hashPassword("fakepassword");
        expect(createSpy).toHaveBeenCalledTimes(1);
        expect(createSpy).toHaveBeenCalledWith("sha1");
        expect(hash).toEqual("fakeHash");
        expect(updateSpy).toHaveBeenCalledTimes(1);
        expect(updateSpy).toHaveBeenCalledWith("fakepasswordmy-salt-value");
        expect(digestSpy).toHaveBeenCalledTimes(1);
    });
    it("validates usernames correctly", () => {
        // By default, all usernames are legal:
        const auth = Authentication_1.default.getInstance();
        expect(auth.isLegalUsername("foo")).toBeTruthy();
        expect(auth.isLegalUsername("bar")).toBeTruthy();
        expect(auth.isLegalUsername("baz")).toBeTruthy();
        // But we can create a list of legal names to restrict the pool:
        const legal_usernames = ["foo", "bar"];
        const auth2 = new Authentication_1.default(new Config_1.default({ Authentication: { legal_usernames } }));
        expect(auth2.isLegalUsername("foo")).toBeTruthy();
        expect(auth2.isLegalUsername("bar")).toBeTruthy();
        expect(auth2.isLegalUsername("baz")).not.toBeTruthy();
    });
});
//# sourceMappingURL=Authentication.test.js.map