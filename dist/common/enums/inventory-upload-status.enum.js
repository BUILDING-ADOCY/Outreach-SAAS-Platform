"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryUploadStatus = void 0;
var InventoryUploadStatus;
(function (InventoryUploadStatus) {
    InventoryUploadStatus["UPLOADED"] = "UPLOADED";
    InventoryUploadStatus["PARSING"] = "PARSING";
    InventoryUploadStatus["VALIDATED"] = "VALIDATED";
    InventoryUploadStatus["PARTIALLY_VALID"] = "PARTIALLY_VALID";
    InventoryUploadStatus["FAILED"] = "FAILED";
    InventoryUploadStatus["COMMITTING"] = "COMMITTING";
    InventoryUploadStatus["COMMITTED"] = "COMMITTED";
})(InventoryUploadStatus || (exports.InventoryUploadStatus = InventoryUploadStatus = {}));
