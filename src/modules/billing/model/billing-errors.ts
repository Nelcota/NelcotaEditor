export class BillingNotConfiguredError extends Error {
    constructor(variableName: string) {
        super(`${variableName} is not set; subscriptions cannot be sold or confirmed`);
        this.name = "BillingNotConfiguredError";
    }
}

export class UnmatchedAsaasEventError extends Error {
    constructor() {
        super("Asaas event has no matching subscription yet");
        this.name = "UnmatchedAsaasEventError";
    }
}

export class AsaasRequestError extends Error {
    constructor(
        operation: string,
        readonly status: number,
    ) {
        super(`Asaas answered ${operation} with HTTP ${status}`);
        this.name = "AsaasRequestError";
    }
}
