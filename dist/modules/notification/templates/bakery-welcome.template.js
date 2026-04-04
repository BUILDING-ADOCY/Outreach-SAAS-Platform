"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderBakeryWelcomeTemplate = void 0;
const renderBakeryWelcomeTemplate = (params) => ({
    subject: `Welcome to Outreach, ${params.bakeryName}`,
    html: `<h1>Welcome to Outreach</h1><p>Hi ${params.ownerName}, your bakery <strong>${params.bakeryName}</strong> is ready to start taking orders.</p>`,
    text: `Hi ${params.ownerName}, your bakery ${params.bakeryName} is ready to start taking orders on Outreach.`,
});
exports.renderBakeryWelcomeTemplate = renderBakeryWelcomeTemplate;
