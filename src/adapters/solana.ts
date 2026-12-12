import { verify } from "@noble/ed25519";
import bs58 from "bs58";
import type { Signature, WalletAddress } from "@/types/thesis";

/**
 * Solana-side helpers: ed25519 signature verification for wallet-signed
 * theses, plus a token-balance lookup skeleton.
 *
 * Canonical message format (UTF-8, exactly what the wallet signs):
 *
 *   01Resolved Thesis Ledger
 *   asset: <assetId>
 *   direction: <at-or-above|at-or-below>
 *   target: <targetPriceUsd>
 *   check-date: <YYYY-MM-DD> 00:00 UTC
 *   posted-at: <unix ms>
 *
 * The exact string is stored on the thesis row; verification replays it
 * byte-for-byte — there is no re-serialization at verify time.
 */
export function buildCanonicalMessage(input: {
  assetId: string;
  direction: "at-or-above" | "at-or-below";
  targetPriceUsd: number;
  checkDateUtc: number;
  postedAt: number;
}): string {
  const day = new Date(input.checkDateUtc).toISOString().slice(0, 10);
  return [
    "01Resolved Thesis Ledger",
    `asset: ${input.assetId}`,
    `direction: ${input.direction}`,
    `target: ${input.targetPriceUsd}`,
    `check-date: ${day} 00:00 UTC`,
    `posted-at: ${input.postedAt}`,
  ].join("\n");
}

/**
 * Verify a wallet signature over a canonical thesis message.
 * Returns false (never throws) for malformed keys, signatures or messages.
 */
export async function verifyThesisSignature(
  wallet: WalletAddress,
  canonicalMessage: string,
  signature: Signature,
): Promise<boolean> {
  try {
    const publicKey = bs58.decode(wallet);
    const sig = bs58.decode(signature);
    if (publicKey.length !== 32 || sig.length !== 64) return false;
    const message = new TextEncoder().encode(canonicalMessage);
    return await verify(sig, message, publicKey);
  } catch {
    return false;
  }
}

/**
 * SPL token balance of `wallet` for `mint`, in whole tokens after applying
 * the mint's decimals. Returns null when the wallet holds no token account.
 *
 * TODO: implement against SOLANA_RPC_URL using getTokenAccountsByOwner
 * (jsonrpc over fetch — no web3.js dependency needed for one call).
 */
export async function tokenBalance(
  rpcUrl: string,
  wallet: WalletAddress,
  mint: string,
): Promise<number | null> {
  void rpcUrl;
  void wallet;
  void mint;
  throw new Error("not implemented");
}
