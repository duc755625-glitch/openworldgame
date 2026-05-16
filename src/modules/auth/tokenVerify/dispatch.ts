import { verifyGoogleToken } from "./google";
import { verifyAppleToken } from "./apple";
import { verifyFacebookToken } from "./facebook";

export type VerifyProviderTokenInput = {
    provider: string;
    token: string;
    nonce?: string;
};

export type VerifiedProviderIdentity = {
    provider: "google" | "apple" | "facebook" | "gamecenter" | string;
    providerUserId: string;
    email?: string | null;
};

export async function verifyProviderToken(input: VerifyProviderTokenInput): Promise<VerifiedProviderIdentity> {
    switch (input.provider) {
        case "google":
            return verifyGoogleToken(input.token);
        case "apple":
            return verifyAppleToken(input.token);
        case "facebook":
            return verifyFacebookToken(input.token);
        case "gamecenter":
            // iOS Game Center login can be handled via Apple auth / device-side token.
            // For this first prototype, we'll reject until you provide the exact token format you’ll send.
            throw new Error("gamecenter_not_supported_in_prototype");
        default:
            throw new Error("unsupported_provider");
    }
}
