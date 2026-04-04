export const renderBakeryWelcomeTemplate = (params: {
  ownerName: string;
  bakeryName: string;
}) => ({
  subject: `Welcome to Outreach, ${params.bakeryName}`,
  html: `<h1>Welcome to Outreach</h1><p>Hi ${params.ownerName}, your bakery <strong>${params.bakeryName}</strong> is ready to start taking orders.</p>`,
  text: `Hi ${params.ownerName}, your bakery ${params.bakeryName} is ready to start taking orders on Outreach.`,
});
