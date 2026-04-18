"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryMovementType = void 0;
var InventoryMovementType;
(function (InventoryMovementType) {
    InventoryMovementType["INITIAL_STOCK"] = "INITIAL_STOCK";
    InventoryMovementType["RESTOCK"] = "RESTOCK";
    InventoryMovementType["MANUAL_ADJUSTMENT"] = "MANUAL_ADJUSTMENT";
    InventoryMovementType["TRANSFER_OUT"] = "TRANSFER_OUT";
    InventoryMovementType["TRANSFER_IN"] = "TRANSFER_IN";
    InventoryMovementType["SALE"] = "SALE";
    InventoryMovementType["ORDER_CANCELLATION"] = "ORDER_CANCELLATION";
    InventoryMovementType["WASTE"] = "WASTE";
    InventoryMovementType["RETURN"] = "RETURN";
})(InventoryMovementType || (exports.InventoryMovementType = InventoryMovementType = {}));
