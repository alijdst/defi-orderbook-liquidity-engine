import { parseUnits } from "ethers";

const DECIMALS = 18;
const MAX_UINT256 = (1n << 256n) - 1n;

export function encodeMarket(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const market = value.trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9._-]{0,31}$/.test(market)) return null;
  return "0x" + Buffer.from(market, "ascii").toString("hex").padEnd(64, "0");
}

export function parsePositiveUnits(value: unknown): bigint | null {
  if (typeof value !== "string" || value.length > 80 || !/^\d+(?:\.\d{1,18})?$/.test(value)) return null;
  try {
    const parsed = parseUnits(value, DECIMALS);
    return parsed > 0n && parsed <= MAX_UINT256 ? parsed : null;
  } catch {
    return null;
  }
}

export function parseOrderId(value: unknown): bigint | null {
  if (typeof value !== "string" || value.length > 78 || !/^\d+$/.test(value)) return null;
  try {
    const parsed = BigInt(value);
    return parsed <= MAX_UINT256 ? parsed : null;
  } catch {
    return null;
  }
}
