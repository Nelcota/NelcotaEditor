import { asc, gt } from "drizzle-orm";
import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { hublaPurchases } from "#/modules/billing/billing.schema";
import { BillingNotConfiguredError } from "#/modules/billing/model/billing-errors";
import { hashBuyerEmail } from "#/modules/billing/server/hubla-purchases.server";
import { getEnvironment } from "#/shared/server/env.server";

const ACCOUNTS_PER_PAGE = 500;
/** Every account id sorts after the empty string, so the first page starts here. */
const FIRST_CURSOR = "";
/** Marks a purchase we granted, so it never collides with a real Hubla invoice id. */
const GRANTED_INVOICE_PREFIX = "granted-";

interface AccountPage {
    accounts: { id: string; email: string }[];
    nextCursor: string | null;
}

async function findAccountPage(cursor: string): Promise<AccountPage> {
    const accounts = await db
        .select({ id: user.id, email: user.email })
        .from(user)
        .where(gt(user.id, cursor))
        .orderBy(asc(user.id))
        .limit(ACCOUNTS_PER_PAGE);
    const last = accounts.at(-1);

    if (last === undefined || accounts.length < ACCOUNTS_PER_PAGE) {
        return { accounts, nextCursor: null };
    }

    return { accounts, nextCursor: last.id };
}

async function grantPage(productId: string, accounts: AccountPage["accounts"]): Promise<number> {
    if (accounts.length === 0) {
        return 0;
    }

    const rows = await db
        .insert(hublaPurchases)
        .values(
            accounts.map((account) => ({
                productId,
                invoiceId: `${GRANTED_INVOICE_PREFIX}${account.id}`,
                buyerEmailHash: hashBuyerEmail(account.email),
            })),
        )
        .onConflictDoNothing({ target: [hublaPurchases.productId, hublaPurchases.invoiceId] })
        .returning({ id: hublaPurchases.id });

    return rows.length;
}

/**
 * Gives every account that exists now the one-time Editor Oculto purchase, as if each had bought
 * it on Hubla. Running it again grants only the accounts created since.
 */
export async function grantPurchaseToExistingAccounts(): Promise<number> {
    const { HUBLA_PRODUCT_ID: productId } = getEnvironment();

    if (productId === undefined) {
        throw new BillingNotConfiguredError("HUBLA_PRODUCT_ID");
    }

    let cursor: string | null = FIRST_CURSOR;
    let grantedCount = 0;

    while (cursor !== null) {
        const page: AccountPage = await findAccountPage(cursor);
        grantedCount += await grantPage(productId, page.accounts);
        cursor = page.nextCursor;
    }

    return grantedCount;
}
