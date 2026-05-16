import type { VerifiedProviderIdentity } from "../tokenVerify/dispatch";

export async function verifyGameCenterToken(_token: string, _nonce?: string): Promise<VerifiedProviderIdentity> {
    // Prototype: implement via Apple/Game Center server verification flow.
    // For now, reject clearly so client can fall back to Apple provider.
    throw new Error("gamecenter_not_supported_in_prototype");
}
