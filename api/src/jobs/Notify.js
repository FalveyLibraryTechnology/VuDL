"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Config_1 = __importDefault(require("../models/Config"));
const http = require("needle");
class Notify {
    _request(channel, body) {
        console.log(`: ntfy (${channel}): ${body}`);
        return http("POST", `https://ntfy.sh/${channel}`, body);
    }
    async run(job) {
        if (!(job.data.body ?? false)) {
            throw new Error("Notify: no body specified");
        }
        const config = Config_1.default.getInstance();
        if (config.notifyMethod !== "ntfy") {
            throw new Error(`Notify: invalid method '${config.notifyMethod}'`);
        }
        const channel = job.data.channel ?? config.ntfyConfig.defaultChannel;
        await this._request(channel, job.data.body);
    }
}
exports.default = Notify;
//# sourceMappingURL=Notify.js.map