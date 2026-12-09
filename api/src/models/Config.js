"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const fs = require("fs");
const ini = require("ini");
class Config {
    static instance;
    ini;
    constructor(ini) {
        this.ini = ini;
    }
    static getInstance() {
        if (!Config.instance) {
            const filename = __dirname.replace(/\\/g, "/") + "/../../vudl.ini";
            let config;
            try {
                config = ini.parse(fs.readFileSync(filename, "utf-8"));
            }
            catch {
                console.warn(`Could not load ${filename}; defaulting to empty configuration.`);
                config = {};
            }
            // ini returns any, but we can cast it to what we need:
            Config.setInstance(new Config(config));
        }
        return Config.instance;
    }
    static setInstance(config) {
        Config.instance = config;
    }
    get jobNamePrefix() {
        return (this.ini["job_name_prefix"] ?? "");
    }
    get backendUrl() {
        return (this.ini["backend_url"] ?? "http://localhost:9000");
    }
    get clientUrl() {
        return this.ini["client_url"];
    }
    get fedoraUsername() {
        return this.ini["fedora_username"];
    }
    get fedoraPassword() {
        return this.ini["fedora_password"];
    }
    get fedoraPidNameSpace() {
        return this.ini["fedora_pid_namespace"];
    }
    get ffmpegPath() {
        return this.ini["ffmpeg_path"];
    }
    get fitsCommand() {
        return this.ini["fits_command"];
    }
    get sessionKey() {
        return (this.ini["session_key"] ?? "vanilla hot cocoa");
    }
    get tesseractPath() {
        return this.ini["tesseract_path"];
    }
    get tesseractAllowedChars() {
        return this.ini["tesseract_allowed_characters"];
    }
    get vufindUrl() {
        return (this.ini["vufind_url"] ?? "");
    }
    get pdfDirectory() {
        return this.ini["pdf_directory"];
    }
    get textcleanerPath() {
        return this.ini["textcleaner_path"];
    }
    get textcleanerSwitches() {
        return this.ini["textcleaner_switches"];
    }
    get holdingArea() {
        const holdingArea = this.ini["holding_area_path"];
        return holdingArea.endsWith("/") ? holdingArea : holdingArea + "/";
    }
    get ocrmypdfPath() {
        return this.ini["ocrmypdf_path"];
    }
    get processedAreaPath() {
        return this.ini["processed_area_path"];
    }
    get restBaseUrl() {
        return this.ini["base_url"];
    }
    get javaPath() {
        return (this.ini["java_path"] ?? "java");
    }
    get tikaConfigFile() {
        return (this.ini["tika_config_file"] ?? null);
    }
    get tikaPath() {
        return this.ini["tika_path"];
    }
    get solrCore() {
        return (this.ini["solr_core"] ?? "biblio");
    }
    get solrUrl() {
        return (this.ini["solr_url"] ?? "http://localhost:8983/solr");
    }
    get solrDocumentCacheDir() {
        return (this.ini["solr_document_cache_dir"] ?? false);
    }
    get allowedOrigins() {
        return (this.ini["allowed_origins"] ?? []);
    }
    get pidNamespace() {
        return (this.ini["fedora_pid_namespace"] ?? "vudl");
    }
    get initialPidValue() {
        return parseInt((this.ini["fedora_initial_pid"] ?? "0"));
    }
    get dataModels() {
        return (this.ini["data_models"] ?? {
            Image: "vudl-system:ImageData",
            PDF: "vudl-system:PDFData",
            DOC: "vudl-system:DOCData",
            Audio: "vudl-system:AudioData",
            Video: "vudl-system:VideoData",
            XLS: "vudl-system:XLSData",
            Text: "vudl-system:TextData",
        });
    }
    get collectionModels() {
        return (this.ini["collection_models"] ?? {
            List: "vudl-system:ListCollection",
            Resource: "vudl-system:ResourceCollection",
            Folder: "vudl-system:FolderCollection",
        });
    }
    get institution() {
        return (this.ini["institution"] ?? "My University");
    }
    get collection() {
        return (this.ini["collection"] ?? "Digital Library");
    }
    get topLevelPids() {
        return (this.ini["top_level_pids"] ?? []);
    }
    get articlesToStrip() {
        return (this.ini["articles_to_strip"] ?? []);
    }
    get trashPid() {
        return (this.ini["trash_pid"] ?? null);
    }
    get favoritePids() {
        const favorites = (this.ini["favorite_pids"] ?? []);
        const trash = this.trashPid;
        if (trash && !favorites.includes(trash)) {
            favorites.push(trash);
        }
        return favorites;
    }
    get languageMap() {
        return (this.ini["LanguageMap"] ?? {});
    }
    get minimumValidYear() {
        return parseInt((this.ini["minimum_valid_year"] ?? "1000"));
    }
    get models() {
        return (this.ini["models"] || {});
    }
    get databaseSettings() {
        return (this.ini["Database"] ?? {});
    }
    get databaseClient() {
        return (this.databaseSettings["client"] ?? "sqlite3");
    }
    get databaseConnectionSettings() {
        return this.databaseSettings["connection"] ?? { filename: "./data/auth.sqlite3" };
    }
    get authenticationSettings() {
        return (this.ini["Authentication"] ?? {});
    }
    get authenticationStrategy() {
        return (this.authenticationSettings["strategy"] ?? "local");
    }
    get authenticationHashAlgorithm() {
        return (this.authenticationSettings["hash_algorithm"] ?? "sha1");
    }
    get authenticationLegalUsernames() {
        return this.authenticationSettings["legal_usernames"] ?? [];
    }
    get authenticationRequirePasswords() {
        if (typeof this.authenticationSettings["require_passwords"] === "boolean") {
            return this.authenticationSettings["require_passwords"];
        }
        const stringValue = (this.authenticationSettings["require_passwords"] ?? "true");
        return stringValue.trim().toLowerCase() !== "false";
    }
    get authenticationSalt() {
        return (this.authenticationSettings["salt"] ?? "VuDLSaltValue");
    }
    get databaseInitialUsers() {
        return (this.authenticationSettings["initial_users"] ?? []);
    }
    get samlCertificate() {
        return (this.authenticationSettings["saml_certificate"] ?? "");
    }
    get samlEntryPoint() {
        return (this.authenticationSettings["saml_entry_point"] ?? "");
    }
    get licenses() {
        return (this.ini["licenses"] ?? {});
    }
    get agentDefaults() {
        return (this.ini["agent"]?.["defaults"] ?? {});
    }
    get agentRoles() {
        return (this.ini["agent"]?.["roles"] ?? []);
    }
    get agentTypes() {
        return (this.ini["agent"]?.["types"] ?? []);
    }
    get dublinCoreFields() {
        return (this.ini["dublin_core"] ?? {});
    }
    get redisConnectionSettings() {
        return (this.ini["queue"]?.["connection"] ?? {});
    }
    get redisDefaultQueueName() {
        return (this.ini["queue"]?.["defaultQueueName"] ?? "vudl");
    }
    get redisQueueJobMap() {
        return (this.ini["queue"]?.["jobMap"] ?? {});
    }
    get redisLockDuration() {
        return parseInt((this.ini["queue"]?.["lockDuration"] ?? "30000"));
    }
    get processMetadataDefaults() {
        return (this.ini["process_metadata_defaults"] ?? {});
    }
    get toolPresets() {
        return (this.ini["tool_presets"] ?? []);
    }
    get sharpOptions() {
        const sharpConfig = this.ini["sharp"];
        const pixelLimit = (sharpConfig?.["limitInputPixels"] ?? "268402689");
        const unlimited = String(sharpConfig?.["unlimited"] ?? "false").toLowerCase() === "true";
        return {
            limitInputPixels: parseInt(pixelLimit),
            unlimited,
        };
    }
    get max409Retries() {
        return parseInt((this.ini["max_409_retries"] ?? "3"));
    }
    get maxUploadSize() {
        // Default to 200MB (1024 * 1024 * 200 = 209715200)
        return parseInt((this.ini["upload"]?.["sizeLimit"] ?? "209715200"));
    }
    get notifyMethod() {
        return (this.ini["notify"]?.["method"] ?? "ntfy");
    }
    get ntfyConfig() {
        return {
            defaultChannel: (this.ini["notify"]?.["ntfy_defaultChannel"] ??
                "vudl-ntfy"),
        };
    }
    get indexerLockRetries() {
        return parseInt((this.ini["indexer"]?.["lockRetries"] ?? "60"));
    }
    get indexerLockWaitMs() {
        return parseInt((this.ini["indexer"]?.["lockWaitMs"] ?? "1000"));
    }
    get indexerExceptionRetries() {
        return parseInt((this.ini["indexer"]?.["exceptionRetries"] ?? "10"));
    }
    get indexerExceptionWaitMs() {
        return parseInt((this.ini["indexer"]?.["exceptionWaitMs"] ?? "500"));
    }
}
exports.default = Config;
//# sourceMappingURL=Config.js.map