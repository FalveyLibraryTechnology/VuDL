"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Authentication_1 = __importDefault(require("./services/Authentication"));
const samlStrategy = Authentication_1.default.getInstance().getSamlStrategy();
console.log(samlStrategy.generateServiceProviderMetadata("", ""));
//# sourceMappingURL=saml-metadata.js.map