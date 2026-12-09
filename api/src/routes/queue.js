"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Arena = require("bull-arena");
const bullmq_1 = require("bullmq");
const Config_1 = __importDefault(require("../models/Config"));
const config = Config_1.default.getInstance();
const connection = config.redisConnectionSettings;
const queueNames = new Set([config.redisDefaultQueueName]);
Object.values(config.redisQueueJobMap).forEach((queue) => {
    queueNames.add(queue);
});
class ArenaQueue extends bullmq_1.Queue {
    get client() {
        // BullMQ 6 removed the public client method, but Arena still expects it; this shim works around the issue:
        return this.getBackend().client;
    }
}
const queue = Arena({
    BullMQ: ArenaQueue,
    FlowBullMQ: bullmq_1.FlowProducer,
    queues: Array.from(queueNames).map((name) => {
        return {
            type: "bullmq",
            name,
            hostId: connection.host ?? "localhost",
            port: connection.port ?? 6379,
            password: connection.password ?? null,
        };
    }),
});
exports.default = queue;
//# sourceMappingURL=queue.js.map