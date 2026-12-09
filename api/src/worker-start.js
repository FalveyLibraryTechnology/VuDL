"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const JobQueue_1 = __importDefault(require("./services/JobQueue"));
JobQueue_1.default.getInstance().start(process.argv[2] ?? null);
//# sourceMappingURL=worker-start.js.map