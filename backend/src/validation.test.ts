import test from "node:test";
import assert from "node:assert/strict";
import { encodeMarket, parseOrderId, parsePositiveUnits } from "./validation";

test("encodeMarket normalizes and right-pads valid symbols", () => {
  assert.equal(encodeMarket("eth-usd"), "0x4554482d555344" + "0".repeat(50));
  assert.equal(encodeMarket(" BTC "), "0x425443" + "0".repeat(58));
});

test("encodeMarket rejects invalid or oversized symbols", () => {
  assert.equal(encodeMarket(""), null);
  assert.equal(encodeMarket("A".repeat(33)), null);
  assert.equal(encodeMarket("ETH/USD"), null);
  assert.equal(encodeMarket(123), null);
});

test("parsePositiveUnits accepts positive values up to 18 decimals", () => {
  assert.equal(parsePositiveUnits("12.5"), 12500000000000000000n);
  assert.equal(parsePositiveUnits("0.000000000000000001"), 1n);
});

test("parsePositiveUnits rejects invalid and zero values", () => {
  for (const value of ["0", "0.0", "-1", "1e3", "1.1234567890123456789", "", 12, null]) {
    assert.equal(parsePositiveUnits(value), null);
  }
});

test("parseOrderId accepts uint256 values and rejects invalid or overflowing values", () => {
  assert.equal(parseOrderId("42"), 42n);
  assert.equal(parseOrderId("0"), 0n);
  assert.equal(parseOrderId("1".repeat(79)), null);
  assert.equal(parseOrderId("-1"), null);
  assert.equal(parseOrderId("1.2"), null);
});
