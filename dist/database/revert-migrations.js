"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = __importDefault(require("./data-source"));
async function revertMigration() {
    await data_source_1.default.initialize();
    await data_source_1.default.undoLastMigration();
    await data_source_1.default.destroy();
}
void revertMigration().catch(async (error) => {
    console.error(`Failed to revert migration: ${error instanceof Error ? error.message : String(error)}`);
    if (data_source_1.default.isInitialized) {
        await data_source_1.default.destroy();
    }
    process.exit(1);
});
