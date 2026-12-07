import { db } from "#/db/database.server";
import { grantPurchaseToExistingAccounts } from "#/modules/billing/server/grant-existing-accounts.server";

// Accounts made before the Editor Oculto went on sale keep using it as if they had bought it.
const grantedCount = await grantPurchaseToExistingAccounts();
console.info(`Granted the Editor Oculto purchase to ${grantedCount} accounts.`);
await db.$client.end();
