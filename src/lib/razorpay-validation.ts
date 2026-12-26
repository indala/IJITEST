import crypto from "node:crypto";

export function toRazorpayAmount(amount: string | number): number | null {
    const normalized = String(amount).trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;

    const [whole, fraction = ""] = normalized.split(".");
    const paise = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
    return Number.isSafeInteger(paise) && paise > 0 ? paise : null;
}

export function verifyRazorpaySignature(
    orderId: string,
    paymentId: string,
    signature: string,
    secret: string,
): boolean {
    if (!orderId || !paymentId || !/^[a-f0-9]{64}$/i.test(signature) || !secret) return false;

    const expected = crypto
        .createHmac("sha256", secret)
        .update(orderId + "|" + paymentId)
        .digest();
    const received = Buffer.from(signature, "hex");

    return received.length === expected.length && crypto.timingSafeEqual(received, expected);
}

export function verifyRazorpayWebhookSignature(
    rawBody: string,
    signature: string,
    secret: string,
): boolean {
    if (!rawBody || !/^[a-f0-9]{64}$/i.test(signature) || !secret) return false;

    const expected = crypto
        .createHmac("sha256", secret)
        .update(rawBody)
        .digest();
    const received = Buffer.from(signature, "hex");

    return received.length === expected.length && crypto.timingSafeEqual(received, expected);
}

export interface RazorpayPaymentDetails {
    id?: string;
    order_id?: string;
    status?: string;
    amount?: number | string;
    currency?: string;
}

export function validateCapturedRazorpayPayment(
    payment: RazorpayPaymentDetails,
    expected: { paymentId: string; orderId: string; amount: string | number; currency: string },
): boolean {
    const expectedAmount = toRazorpayAmount(expected.amount);
    const actualAmount = typeof payment.amount === "number" || typeof payment.amount === "string"
        ? Number(payment.amount)
        : NaN;

    return Boolean(
        expectedAmount !== null &&
        payment.id === expected.paymentId &&
        payment.order_id === expected.orderId &&
        payment.status === "captured" &&
        Number.isSafeInteger(actualAmount) &&
        actualAmount === expectedAmount &&
        payment.currency?.toUpperCase() === expected.currency.toUpperCase()
    );
}
