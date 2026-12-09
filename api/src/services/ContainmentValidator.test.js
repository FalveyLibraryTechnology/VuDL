"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Config_1 = __importDefault(require("../models/Config"));
const ContainmentValidator_1 = __importDefault(require("./ContainmentValidator"));
describe("ContainmentValidator", () => {
    describe("checkForParentModelErrors", () => {
        let validator;
        beforeEach(() => {
            Config_1.default.setInstance(new Config_1.default({ trash_pid: "trash:123" }));
            validator = ContainmentValidator_1.default.getInstance();
        });
        it("won't allow data in non-trash folder", () => {
            expect(validator.checkForParentModelErrors("foo:123", ["vudl-system:FolderModel"], ["vudl-system:DataModel"])).toEqual("Illegal parent foo:123; not a collection!");
        });
        it("will allow data in trash folder", () => {
            expect(validator.checkForParentModelErrors("trash:123", ["vudl-system:FolderModel"], ["vudl-system:DataModel"])).toEqual(null);
        });
    });
});
//# sourceMappingURL=ContainmentValidator.test.js.map