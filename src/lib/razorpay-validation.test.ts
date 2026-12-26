import assert from "node:assert/strict";
import test from "node:test";
import crypto from "node:crypto";
import {
    toRazorpayAmount,
    validateCapturedRazorpayPayment,
    verifyRazorpaySignature,
    verifyRazorpayWebhookSignature,
} from "./razorpay-validation";

const SECRET = "razorpay-test-secret";

test("converts exact INR decimal values to paise without floating point rounding", () => {
    assert.equal(toRazorpayAmount("2500"), 250000);
    assert.equal(toRazorpayAmount("2500.5"), 250050);
    assert.equal(toRazorpayAmount("2500.50"), 250050);
    assert.equal(toRazorpayAmount("0.01"), 1);
    assert.equal(toRazorpayAmount("0"), null);
    assert.equal(toRazorpayAmount("-1"), null);
    assert.equal(toRazorpayAmount("1.001"), null);
    assert.equal(toRazorpayAmount("not-a-number"), null);
});

test("validates Razorpay checkout signatures and rejects malformed or tampered values", () => {
    const orderId = "order_123";
    const paymentId = "pay_123";
    const signature = crypto.createHmac("sha256", SECRET).update(orderId + "|" + paymentId).digest("hex");

    assert.equal(verifyRazorpaySignature(orderId, paymentId, signature, SECRET), true);
    assert.equal(verifyRazorpaySignature(orderId, paymentId, signature.slice(0, -1) + "0", SECRET), false);
    assert.equal(verifyRazorpaySignature("order_other", paymentId, signature, SECRET), false);
    assert.equal(verifyRazorpaySignature(orderId, paymentId, "bad", SECRET), false);
    assert.equal(verifyRazorpaySignature(orderId, paymentId, signature, ""), false);
});

test("validates Razorpay webhook signatures against raw body and rejects tampering", () => {
    const rawBody = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_123" } } } });
    const signature = crypto.createHmac("sha256", SECRET).update(rawBody).digest("hex");

    assert.equal(verifyRazorpayWebhookSignature(rawBody, signature, SECRET), true);
    assert.equal(verifyRazorpayWebhookSignature(rawBody + " ", signature, SECRET), false);
    assert.equal(verifyRazorpayWebhookSignature(rawBody, signature.slice(0, -1) + (signature.endsWith("0") ? "1" : "0"), SECRET), false);
    assert.equal(verifyRazorpayWebhookSignature(rawBody, "bad", SECRET), false);
    assert.equal(verifyRazorpayWebhookSignature(rawBody, signature, ""), false);
});

const expected = { paymentId: "pay_123", orderId: "order_123", amount: "2500.00", currency: "INR" };
const captured = {
    id: "pay_123",
    order_id: "order_123",
    status: "captured",
    amount: 250000,
    currency: "INR",
};

test("accepts only captured Razorpay payment matching payment, order, amount, and currency", () => {
    assert.equal(validateCapturedRazorpayPayment(captured, expected), true);
});

test("rejects authorized-but-not-captured Razorpay payments", () => {
    assert.equal(validateCapturedRazorpayPayment({ ...captured, status: "authorized" }, expected), false);
});

test("rejects Razorpay payment with mismatched order, amount, currency, or payment ID", () => {
    assert.equal(validateCapturedRazorpayPayment({ ...captured, order_id: "order_other" }, expected), false);
    assert.equal(validateCapturedRazorpayPayment({ ...captured, amount: 249999 }, expected), false);
    assert.equal(validateCapturedRazorpayPayment({ ...captured, currency: "USD" }, expected), false);
    assert.equal(validateCapturedRazorpayPayment({ ...captured, id: "pay_other" }, expected), false);
});
