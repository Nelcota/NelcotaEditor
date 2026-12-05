export const SUBSCRIPTION_PRICE_CENTS = 4990;
export const CENTS_PER_REAL = 100;
export const SUBSCRIPTION_ITEM_NAME = "Editor Oculto mensal";
/** Hubla sells the subscription; its webhook grants access to the account with the same email. */
export const SUBSCRIPTION_CHECKOUT_URL = "https://hub.la/g/y3PkNjrIVMhCxWBcKLf1";

/**
 * pending: the checkout was opened and not paid yet. active: paid and renewing. overdue: a monthly
 * charge is late. canceled: no more charges; access lasts until what was paid runs out.
 */
export const SUBSCRIPTION_STATUSES = ["pending", "active", "overdue", "canceled"] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

/** A card charge can confirm a day or two after its due date; access holds meanwhile. */
export const ACCESS_GRACE_DAYS = 3;
/** How long the Asaas checkout page stays open. */
export const CHECKOUT_LIFETIME_MINUTES = 60;
/**
 * A payment made just before the checkout expires can take a while to show in Asaas's payment
 * list. Until this passes, an expired checkout with no payment listed is not taken as unpaid.
 */
export const CHECKOUT_PAYMENT_LAG_MINUTES = 30;
