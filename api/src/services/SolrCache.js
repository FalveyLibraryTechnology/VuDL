"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SolrCache = void 0;
const Config_1 = __importDefault(require("../models/Config"));
const fs_1 = require("fs");
const glob = require("glob");
const path = require("path");
class SolrCache {
    static instance;
    cacheDir;
    constructor(cacheDir = false) {
        this.cacheDir = cacheDir;
    }
    static getInstance() {
        if (!SolrCache.instance) {
            const config = Config_1.default.getInstance();
            SolrCache.instance = new SolrCache(config.solrDocumentCacheDir);
        }
        return SolrCache.instance;
    }
    isEnabled() {
        return this.cacheDir !== false;
    }
    /**
     * Returns the path to the PID file in the document cache if caching is enabled, false otherwise.
     *
     * @param pid PID being indexed
     * @param extension File extension to use (default = json)
     * @returns false | string
     */
    getDocumentCachePath(pid, extension = "json") {
        if (!this.isEnabled()) {
            return false;
        }
        // Create a file path that will prevent too many files from being stored in the
        // same directory together:
        const [namespace, number] = pid.split(":");
        const paddedNumber = "0000000000" + number;
        const len = paddedNumber.length;
        const chunk1 = paddedNumber.substring(len - 9, len - 6);
        const chunk2 = paddedNumber.substring(len - 6, len - 3);
        const chunk3 = paddedNumber.substring(len - 3, len);
        return `${this.cacheDir}/${namespace}/${chunk1}/${chunk2}/${chunk3}/${number}.${extension}`;
    }
    getLockFileForPid(pid, action) {
        if (!this.isEnabled()) {
            throw new Error("getLockFileForPid not supported when cache disabled");
        }
        return this.getDocumentCachePath(pid, action + ".lock");
    }
    lockPidIfEnabled(pid, action) {
        if (this.isEnabled()) {
            this.writeFile(this.getLockFileForPid(pid, action), "");
        }
    }
    tolerantDeleteFile(file) {
        if ((0, fs_1.existsSync)(file)) {
            try {
                (0, fs_1.rmSync)(file);
            }
            catch (e) {
                // Since we don't have file locking in place, it's possible that a
                // file might get deleted by another process in between the exists
                // check and the delete call. This will trigger an exception, but
                // as long as the file is really deleted, we don't mind. If the file
                // still exists, though, we should rethrow the exception.
                if ((0, fs_1.existsSync)(file)) {
                    throw e;
                }
            }
        }
    }
    unlockPidIfEnabled(pid, action) {
        if (this.isEnabled()) {
            this.tolerantDeleteFile(this.getLockFileForPid(pid, action));
        }
    }
    isPidLocked(pid, action) {
        return (0, fs_1.existsSync)(this.getLockFileForPid(pid, action));
    }
    purgeFromCacheIfEnabled(pid) {
        const cacheFile = this.getDocumentCachePath(pid);
        if (cacheFile !== false) {
            this.tolerantDeleteFile(cacheFile);
        }
    }
    /**
     * Write a file to disk, creating the full directory path if necessary.
     *
     * @param file Filename
     * @param data Data to save
     */
    writeFile(file, data) {
        const dirname = path.dirname(file);
        if (!(0, fs_1.existsSync)(dirname)) {
            (0, fs_1.mkdirSync)(dirname, { recursive: true });
        }
        (0, fs_1.writeFileSync)(file, data);
    }
    writeToCacheIfEnabled(pid, data) {
        // Get filename; if it's false, cache is disabled:
        const file = this.getDocumentCachePath(pid);
        if (file === false) {
            return;
        }
        this.writeFile(file, data);
    }
    /**
     * Returns an array of JSON files in the cache when cache is enabled, false otherwise.
     */
    getDocumentsFromCache() {
        if (!this.isEnabled()) {
            return false;
        }
        let pattern = this.cacheDir + "/**/**/**/*.json";
        const options = { nocase: true };
        // Special case for Windows -- we need to account for drive letters:
        const colonIndex = pattern.indexOf(":");
        if (colonIndex > -1) {
            options.root = pattern.substring(0, colonIndex + 2);
            pattern = pattern.substring(colonIndex + 1);
        }
        return glob.sync(pattern, options);
    }
    getDocumentFromCache(pid) {
        const path = this.getDocumentCachePath(pid);
        if (path && (0, fs_1.existsSync)(path)) {
            const doc = this.readSolrAddDocFromFile(path);
            return doc?.add?.doc ?? false;
        }
        return false;
    }
    readSolrAddDocFromFile(file) {
        return JSON.parse((0, fs_1.readFileSync)(file).toString());
    }
    exportCombinedFiles(targetDir, batchSize = 1000) {
        const docs = this.getDocumentsFromCache();
        // No contents?  Nothing to do.
        if (docs === false) {
            return;
        }
        let document = [];
        let currentBatch = { file: "", size: 0 };
        docs.forEach((file) => {
            const nextObject = this.readSolrAddDocFromFile(file);
            if (nextObject?.add?.doc === undefined) {
                console.error(`Fatal error: Unexpected data in ${file}`);
                return;
            }
            document.push(nextObject.add.doc);
            if (currentBatch.file === "") {
                currentBatch.file = file.replace(new RegExp("^" + this.cacheDir), targetDir);
                console.log(`Starting batch ${currentBatch.file}`);
            }
            currentBatch.size++;
            if (currentBatch.size == batchSize) {
                this.writeFile(currentBatch.file, JSON.stringify(document));
                document = [];
                currentBatch = { file: "", size: 0 };
            }
        });
        if (currentBatch.size > 0) {
            this.writeFile(currentBatch.file, JSON.stringify(document));
        }
    }
}
exports.SolrCache = SolrCache;
exports.default = SolrCache;
//# sourceMappingURL=SolrCache.js.map