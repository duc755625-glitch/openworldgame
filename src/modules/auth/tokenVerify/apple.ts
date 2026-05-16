import type { VerifiedProviderIdentity } from "./dispatch";

export async function verifyAppleToken(token: string): Promise<VerifiedProviderIdentity> {
    // PROTOTYPE STUB:
    // Replace with real Apple identity token verification (JWKS),
    // then extract stable subject + email.
    return {
        provider: "apple",
        providerUserId: `apple_${token.slice(0, 24)}`
    };
}
