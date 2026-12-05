import assert from "node:assert/strict";
import test from "node:test";
import { canReuseExistingAuthorAccount } from "./submission-identity";

const existingUser = {
    id: "author-user-1",
    email: "author@example.com",
    isActive: true,
    isEmailVerified: true,
};

test("allows an authenticated owner to reuse their verified author account", () => {
    assert.equal(
        canReuseExistingAuthorAccount(
            { id: "author-user-1", email: "AUTHOR@example.com" },
            existingUser,
            " author@example.com ",
        ),
        true,
    );
});

test("rejects unauthenticated submissions that target an existing author email", () => {
    assert.equal(canReuseExistingAuthorAccount(null, existingUser, existingUser.email), false);
});

test("rejects a different signed-in user even when the submitted email matches", () => {
    assert.equal(
        canReuseExistingAuthorAccount(
            { id: "attacker-user", email: existingUser.email },
            existingUser,
            existingUser.email,
        ),
        false,
    );
});

test("rejects mismatched session, account, or submitted email identities", () => {
    assert.equal(
        canReuseExistingAuthorAccount(
            { id: existingUser.id, email: "other@example.com" },
            existingUser,
            existingUser.email,
        ),
        false,
    );
    assert.equal(
        canReuseExistingAuthorAccount(
            { id: existingUser.id, email: existingUser.email },
            existingUser,
            "other@example.com",
        ),
        false,
    );
});

test("rejects inactive or unverified existing author accounts", () => {
    assert.equal(
        canReuseExistingAuthorAccount(
            { id: existingUser.id, email: existingUser.email },
            { ...existingUser, isActive: false },
            existingUser.email,
        ),
        false,
    );
    assert.equal(
        canReuseExistingAuthorAccount(
            { id: existingUser.id, email: existingUser.email },
            { ...existingUser, isEmailVerified: false },
            existingUser.email,
        ),
        false,
    );
});
