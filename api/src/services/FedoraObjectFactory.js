"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Config_1 = __importDefault(require("../models/Config"));
const FedoraObject_1 = require("../models/FedoraObject");
const Database_1 = __importDefault(require("./Database"));
class FedoraObjectFactory {
    static instance = null;
    config;
    database;
    constructor(config, database) {
        this.config = config;
        this.database = database;
    }
    static getInstance() {
        if (this.instance === null) {
            this.instance = new FedoraObjectFactory(Config_1.default.getInstance(), Database_1.default.getInstance());
        }
        return this.instance;
    }
    log(logger = null, msg = "") {
        if (logger !== null) {
            logger.info(msg);
        }
    }
    async build(model, title, state = "Inactive", parentPid = null, logger = null) {
        const pid = await this.database.getNextPid(this.config.pidNamespace);
        const object = await FedoraObject_1.FedoraObject.build(pid, logger, this.config);
        object.title = title;
        object.parentPid = parentPid;
        await object.initialize(state, model);
        return object;
    }
}
exports.default = FedoraObjectFactory;
//# sourceMappingURL=FedoraObjectFactory.js.map