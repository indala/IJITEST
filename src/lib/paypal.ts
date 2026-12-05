import "server-only";

import {
    type PayPalCapturePayload,
    type PayPalOrderPayload,
    validatePayPalCapturePayload,
    validatePayPalOrderPayload,
} from "./paypal-validation";

export { validatePayPalCapturePayload, validatePayPalOrderPayload };

export interface PayPalVerificationInput {
    transactionId: string;
    expectedAmount: string;
    expectedCurrency: string;
}

export interface PayPalVerificationResult {
    configured: boolean;
    verified: boolean;
    reason?: string | undefined;
    providerOrderId?: string | undefined;
    captureId?: string | undefined;
    paidAmount?: string | undefined;
    paidCurrency?: string | undefined;
}

interface PayPalConfig {
    clientId: string;
    clientSecret: string;
    apiBase: string;
    merchantEmail: string;
    merchantId: string;
}

function getPayPalConfig(): PayPalConfig | null {
    const clientId = (process.env["PAYPAL_CLIENT_ID"] || "").trim();
    const clientSecret = (process.env["PAYPAL_CLIENT_SECRET"] || "").trim();
    const merchantEmail = (process.env["PAYPAL_MERCHANT_EMAIL"] || "").trim().toLowerCase();
    const merchantId = (process.env["PAYPAL_MERCHANT_ID"] || "").trim();

    if (!clientId || !clientSecret || (!merchantEmail && !merchantId)) {
        return null;
    }

    const explicitBase = (process.env["PAYPAL_API_BASE"] || "").trim();
    const apiBase =
        explicitBase ||
        (process.env["PAYPAL_SANDBOX"] === "true"
            ? "https://api-m.sandbox.paypal.com"
            : "https://api-m.paypal.com");

    return {
        clientId,
        clientSecret,
        apiBase: apiBase.replace(/\/+$/, ""),
        merchantEmail,
        merchantId,
    };
}

export function isPayPalApiConfigured(): boolean {
    return getPayPalConfig() !== null;
}



async function fetchPayPalAccessToken(config: PayPalConfig): Promise<string> {
    const credentials = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
    const response = await fetch(`${config.apiBase}/v1/oauth2/token`, {
        method: "POST",
        headers: {
            Authorization: `Basic ${credentials}`,
            "Content-Type": "application/x-www-form-urlencoded",
        },
        body: "grant_type=client_credentials",
        signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
        throw new Error(`PayPal OAuth token request failed with status ${response.status}`);
    }

    const data = (await response.json()) as { access_token?: string };
    if (!data.access_token) {
        throw new Error("PayPal OAuth response missing access_token");
    }

    return data.access_token;
}

export async function verifyPayPalTransactionWithApi(
    input: PayPalVerificationInput,
): Promise<PayPalVerificationResult> {
    const config = getPayPalConfig();
    if (!config) {
        return {
            configured: false,
            verified: false,
            reason: "PayPal API verification is not configured.",
        };
    }

    const txId = (input.transactionId || "").trim();
    if (!txId) {
        return { configured: true, verified: false, reason: "Missing PayPal transaction ID." };
    }

    try {
        const token = await fetchPayPalAccessToken(config);
        const orderRes = await fetch(
            `${config.apiBase}/v2/checkout/orders/${encodeURIComponent(txId)}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                signal: AbortSignal.timeout(15_000),
            },
        );

        if (orderRes.ok) {
            const orderJson = (await orderRes.json()) as PayPalOrderPayload;
            if (orderJson.id !== txId) {
                return {
                    configured: true,
                    verified: false,
                    reason: "PayPal returned an order ID that does not match the submitted reference.",
                };
            }
            const check = validatePayPalOrderPayload(
                orderJson,
                input.expectedAmount,
                input.expectedCurrency,
                { merchantEmail: config.merchantEmail, merchantId: config.merchantId },
            );
            return {
                configured: true,
                verified: check.verified,
                reason: check.reason,
                providerOrderId: orderJson.id,
                captureId: check.captureId,
                paidAmount: check.paidAmount,
                paidCurrency: check.paidCurrency,
            };
        }

        if (orderRes.status === 404) {
            const captureRes = await fetch(
                `${config.apiBase}/v2/payments/captures/${encodeURIComponent(txId)}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    signal: AbortSignal.timeout(15_000),
                },
            );

            if (captureRes.ok) {
                const captureJson = (await captureRes.json()) as PayPalCapturePayload;
                if (captureJson.id !== txId) {
                    return {
                        configured: true,
                        verified: false,
                        reason: "PayPal returned a capture ID that does not match the submitted reference.",
                    };
                }
                const check = validatePayPalCapturePayload(
                    captureJson,
                    input.expectedAmount,
                    input.expectedCurrency,
                    { merchantEmail: config.merchantEmail, merchantId: config.merchantId },
                );
                return {
                    configured: true,
                    verified: check.verified,
                    reason: check.reason,
                    captureId: check.captureId,
                    paidAmount: check.paidAmount,
                    paidCurrency: check.paidCurrency,
                };
            }
        }

        return {
            configured: true,
            verified: false,
            reason: "PayPal transaction could not be found or verified with PayPal.",
        };
    } catch (error) {
        console.error("PayPal API verification error:", error);
        return {
            configured: true,
            verified: false,
            reason: "Unable to verify PayPal transaction at this time.",
        };
    }
}
