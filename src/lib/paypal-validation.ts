export interface PayPalOrderPayload {
    id?: string;
    status?: string;
    purchase_units?: Array<{
        payee?: {
            email_address?: string;
            merchant_id?: string;
        };
        amount?: {
            currency_code?: string;
            value?: string;
        };
        payments?: {
            captures?: Array<{
                id?: string;
                status?: string;
                amount?: {
                    currency_code?: string;
                    value?: string;
                };
            }>;
        };
    }>;
}

export interface PayPalCapturePayload {
    id?: string;
    status?: string;
    amount?: {
        currency_code?: string;
        value?: string;
    };
    payee?: {
        email_address?: string;
        merchant_id?: string;
    };
}

type PayPalValidationResult = {
    verified: boolean;
    reason?: string;
    captureId?: string;
    paidAmount?: string;
    paidCurrency?: string;
};

function matchesMerchant(
    payee: { email_address?: string; merchant_id?: string } | undefined,
    merchant: { merchantEmail: string; merchantId: string },
): boolean {
    const payeeEmail = (payee?.email_address || "").trim().toLowerCase();
    const payeeId = (payee?.merchant_id || "").trim();
    const emailMatches = Boolean(merchant.merchantEmail) &&
        payeeEmail === merchant.merchantEmail.trim().toLowerCase();
    const idMatches = Boolean(merchant.merchantId) &&
        payeeId === merchant.merchantId.trim();
    return emailMatches || idMatches;
}

function toMinorUnits(value: string): bigint | null {
    const normalized = value.trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
    const [whole, fraction = ""] = normalized.split(".");
    try {
        return BigInt(whole!) * 100n + BigInt(fraction.padEnd(2, "0"));
    } catch {
        return null;
    }
}

function validateAmountAndCurrency(
    amount: { currency_code?: string; value?: string } | undefined,
    expectedAmount: string,
    expectedCurrency: string,
): { valid: true; paidAmount: string; paidCurrency: string } | { valid: false; reason: string } {
    const paidCurrency = (amount?.currency_code || "").trim().toUpperCase();
    const targetCurrency = expectedCurrency.trim().toUpperCase();
    if (!paidCurrency || paidCurrency !== targetCurrency) {
        return {
            valid: false,
            reason: `Currency mismatch: expected ${targetCurrency}, got ${paidCurrency || "unknown"}.`,
        };
    }

    const paidValue = amount?.value || "";
    const paidMinor = toMinorUnits(paidValue);
    const expectedMinor = toMinorUnits(expectedAmount);
    if (paidMinor === null || expectedMinor === null || paidMinor !== expectedMinor) {
        return {
            valid: false,
            reason: `Amount mismatch: expected ${expectedAmount} ${targetCurrency}, got ${paidValue || "unknown"} ${paidCurrency}.`,
        };
    }

    return { valid: true, paidAmount: paidValue, paidCurrency };
}

export function validatePayPalOrderPayload(
    order: PayPalOrderPayload,
    expectedAmount: string,
    expectedCurrency: string,
    merchant: { merchantEmail: string; merchantId: string },
): PayPalValidationResult {
    if (!order.id || order.status !== "COMPLETED") {
        return {
            verified: false,
            reason: `PayPal order status is '${order.status || "unknown"}', expected a completed order.`,
        };
    }

    if (!order.purchase_units || order.purchase_units.length !== 1) {
        return { verified: false, reason: "PayPal order must contain exactly one purchase unit." };
    }

    const unit = order.purchase_units[0]!;
    if (!matchesMerchant(unit.payee, merchant)) {
        return { verified: false, reason: "PayPal payee does not match the journal merchant account." };
    }

    // An order's COMPLETED status is not sufficient by itself: require a completed capture.
    const captures = unit.payments?.captures || [];
    const completedCaptures = captures.filter((capture) => capture.status === "COMPLETED");
    if (completedCaptures.length !== 1 || !completedCaptures[0]?.id) {
        return {
            verified: false,
            reason: "PayPal order must contain exactly one completed capture with an ID.",
        };
    }

    const capture = completedCaptures[0];
    const amountCheck = validateAmountAndCurrency(
        capture.amount,
        expectedAmount,
        expectedCurrency,
    );
    if (!amountCheck.valid) {
        return { verified: false, reason: amountCheck.reason };
    }

    return {
        verified: true,
        captureId: capture.id!,
        paidAmount: amountCheck.paidAmount,
        paidCurrency: amountCheck.paidCurrency,
    };
}

export function validatePayPalCapturePayload(
    capture: PayPalCapturePayload,
    expectedAmount: string,
    expectedCurrency: string,
    merchant: { merchantEmail: string; merchantId: string },
): PayPalValidationResult {
    if (!capture.id || capture.status !== "COMPLETED") {
        return {
            verified: false,
            reason: `PayPal capture status is '${capture.status || "unknown"}', expected a completed capture with an ID.`,
        };
    }

    if (!matchesMerchant(capture.payee, merchant)) {
        return {
            verified: false,
            reason: "PayPal capture payee does not match the journal merchant account or is missing.",
        };
    }

    const amountCheck = validateAmountAndCurrency(
        capture.amount,
        expectedAmount,
        expectedCurrency,
    );
    if (!amountCheck.valid) {
        return { verified: false, reason: amountCheck.reason };
    }

    return {
        verified: true,
        captureId: capture.id,
        paidAmount: amountCheck.paidAmount,
        paidCurrency: amountCheck.paidCurrency,
    };
}
