import type { VerifiedProviderIdentity } from "./dispatch";

export async function verifyGoogleToken(token: string): Promise<VerifiedProviderIdentity> {
    // PROTOTYPE STUB:
    // Replace with real Google token verification (JWKS / tokeninfo endpoint),
    // then extract stable sub + email.
    return {
        provider: "google",
        providerUserId: `google_${token.slice(0, 24)}`
    };
}
