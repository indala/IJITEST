import assert from "node:assert/strict";
import test from "node:test";
import {
    validatePayPalCapturePayload,
    validatePayPalOrderPayload,
} from "./paypal-validation";

const MERCHANT = {
    merchantEmail: "razh1977@gmail.com",
    merchantId: "MERCHANT123",
};

test("accepts COMPLETED PayPal order matching merchant, currency, and amount", () => {
    const res = validatePayPalOrderPayload(
        {
            id: "ORDER-1",
            status: "COMPLETED",
            purchase_units: [
                {
                    payee: { email_address: "RAZH1977@GMAIL.COM" },
                    amount: { currency_code: "USD", value: "50.00" },
                    payments: {
                        captures: [
                            {
                                id: "CAP-1",
                                status: "COMPLETED",
                                amount: { currency_code: "USD", value: "50.00" },
                            },
                        ],
                    },
                },
            ],
        },
        "50.00",
        "USD",
        MERCHANT,
    );
    assert.equal(res.verified, true);
    assert.equal(res.captureId, "CAP-1");
});

test("rejects non-completed PayPal order", () => {
    const res = validatePayPalOrderPayload(
        {
            id: "ORDER-2",
            status: "PENDING",
            purchase_units: [
                {
                    payee: { email_address: "razh1977@gmail.com" },
                    amount: { currency_code: "USD", value: "50.00" },
                },
            ],
        },
        "50.00",
        "USD",
        MERCHANT,
    );
    assert.equal(res.verified, false);
});

test("rejects PayPal order paid to wrong merchant account", () => {
    const res = validatePayPalOrderPayload(
        {
            id: "ORDER-3",
            status: "COMPLETED",
            purchase_units: [
                {
                    payee: { email_address: "attacker@example.com", merchant_id: "OTHER" },
                    amount: { currency_code: "USD", value: "50.00" },
                },
            ],
        },
        "50.00",
        "USD",
        MERCHANT,
    );
    assert.equal(res.verified, false);
});

test("rejects PayPal order with mismatched currency or underpaid amount", () => {
    const wrongCurrency = validatePayPalOrderPayload(
        {
            id: "ORDER-4",
            status: "COMPLETED",
            purchase_units: [
                {
                    payee: { email_address: "razh1977@gmail.com" },
                    amount: { currency_code: "EUR", value: "50.00" },
                },
            ],
        },
        "50.00",
        "USD",
        MERCHANT,
    );
    assert.equal(wrongCurrency.verified, false);

    const underpaid = validatePayPalOrderPayload(
        {
            id: "ORDER-5",
            status: "COMPLETED",
            purchase_units: [
                {
                    payee: { email_address: "razh1977@gmail.com" },
                    amount: { currency_code: "USD", value: "10.00" },
                },
            ],
        },
        "50.00",
        "USD",
        MERCHANT,
    );
    assert.equal(underpaid.verified, false);
});

test("rejects PayPal capture missing payee when merchant is configured", () => {
    const res = validatePayPalCapturePayload(
        {
            id: "CAP-2",
            status: "COMPLETED",
            amount: { currency_code: "USD", value: "50.00" },
        },
        "50.00",
        "USD",
        MERCHANT,
    );
    assert.equal(res.verified, false);
});

test("rejects a COMPLETED order without a completed capture", () => {
    const res = validatePayPalOrderPayload(
        {
            id: "ORDER-NO-CAPTURE",
            status: "COMPLETED",
            purchase_units: [{
                payee: { email_address: "razh1977@gmail.com" },
                amount: { currency_code: "USD", value: "50.00" },
                payments: { captures: [] },
            }],
        },
        "50.00",
        "USD",
        MERCHANT,
    );
    assert.equal(res.verified, false);
});

test("rejects underpayment even when it is within one cent", () => {
    const res = validatePayPalCapturePayload(
        {
            id: "CAP-UNDERPAID",
            status: "COMPLETED",
            payee: { email_address: "razh1977@gmail.com" },
            amount: { currency_code: "USD", value: "49.99" },
        },
        "50.00",
        "USD",
        MERCHANT,
    );
    assert.equal(res.verified, false);
});

test("rejects a PayPal order with multiple purchase units or completed captures", () => {
    const multipleUnits = validatePayPalOrderPayload(
        {
            id: "ORDER-MULTI-UNIT",
            status: "COMPLETED",
            purchase_units: [
                {
                    payee: { email_address: "razh1977@gmail.com" },
                    payments: { captures: [{ id: "CAP-1", status: "COMPLETED", amount: { currency_code: "USD", value: "50.00" } }] },
                },
                {
                    payee: { email_address: "attacker@example.com" },
                    payments: { captures: [{ id: "CAP-2", status: "COMPLETED", amount: { currency_code: "USD", value: "100.00" } }] },
                },
            ],
        },
        "50.00",
        "USD",
        MERCHANT,
    );
    assert.equal(multipleUnits.verified, false);
});
