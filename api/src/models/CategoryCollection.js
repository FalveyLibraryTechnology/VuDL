"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const glob = require("glob");
const Category_1 = require("./Category");
class CategoryCollection {
    dir;
    categories = [];
    constructor(dir) {
        this.dir = dir;
        this.categories = glob.sync(dir + "/*").map(function (dir) {
            return new Category_1.Category(dir);
        });
    }
    raw() {
        return this.categories.map(function (category) {
            return category.raw();
        });
    }
}
exports.default = CategoryCollection;
//# sourceMappingURL=CategoryCollection.js.map