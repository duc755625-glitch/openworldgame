import type { VerifiedProviderIdentity } from "./dispatch";

export async function verifyFacebookToken(token: string): Promise<VerifiedProviderIdentity> {
    // PROTOTYPE STUB:
    // Replace with real Facebook token verification (Graph API),
    // then extract stable user id + email.
    return {
        provider: "facebook",
        providerUserId: `facebook_${token.slice(0, 24)}`
    };
}
