import "dotenv/config";
import express from "express";
import { Contract, JsonRpcProvider, Wallet, isAddress } from "ethers";
import { encodeMarket, parseOrderId, parsePositiveUnits } from "./validation";

const app = express();
app.use(express.json({ limit: "16kb" }));

const provider = new JsonRpcProvider(process.env.RPC_URL ?? "http://127.0.0.1:8545");
const privateKey = process.env.PRIVATE_KEY;
const signer = privateKey ? new Wallet(privateKey, provider) : undefined;

const orderBookAbi = [
  "function nextOrderId() view returns (uint256)",
  "function placeOrder(bytes32 market,uint8 side,uint256 price,uint256 amount) returns (uint256)",
  "function cancelOrder(uint256 orderId)",
  "event OrderPlaced(uint256 indexed orderId,address indexed trader,bytes32 indexed market,uint8 side,uint256 price,uint256 amount)",
  "event OrderCancelled(uint256 indexed orderId,address indexed trader)"
];
const poolAbi = ["function deposits(address) view returns (uint256)"];
const tokenAbi = ["function decimals() view returns (uint8)"];

const orderBookAddress = process.env.ORDERBOOK_ADDRESS;
const poolAddress = process.env.POOL_ADDRESS;
const tokenAddress = process.env.TOKEN_ADDRESS;
const orderBook = orderBookAddress ? new Contract(orderBookAddress, orderBookAbi, signer ?? provider) : undefined;
const pool = poolAddress ? new Contract(poolAddress, poolAbi, provider) : undefined;
const token = tokenAddress ? new Contract(tokenAddress, tokenAbi, provider) : undefined;

app.get("/health", async (_req, res) => {
  try {
    const network = await provider.getNetwork();
    res.json({ status: "ok", chainId: network.chainId.toString(), signerConfigured: Boolean(signer) });
  } catch {
    res.status(503).json({ status: "error", message: "RPC unavailable" });
  }
});

app.get("/orders/next-id", async (_req, res) => {
  if (!orderBook) return res.status(503).json({ error: "ORDERBOOK_ADDRESS is not configured" });
  try {
    const id = await orderBook.nextOrderId();
    res.json({ nextOrderId: id.toString() });
  } catch {
    res.status(502).json({ error: "Unable to read order ID from RPC" });
  }
});

app.get("/pool/balance/:address", async (req, res) => {
  if (!pool || !token) return res.status(503).json({ error: "Pool/token address is not configured" });
  if (!isAddress(req.params.address)) return res.status(400).json({ error: "Invalid address" });
  try {
    const [balance, decimals] = await Promise.all([pool.deposits(req.params.address), token.decimals()]);
    res.json({ address: req.params.address, balance: balance.toString(), decimals: Number(decimals) });
  } catch {
    res.status(502).json({ error: "Unable to read pool balance from RPC" });
  }
});

app.post("/orders", async (req, res) => {
  if (!orderBook || !signer) return res.status(503).json({ error: "Orderbook or signer is not configured" });

  const { asset, isBuy, price, amount } = req.body ?? {};
  const market = encodeMarket(asset);
  const parsedPrice = parsePositiveUnits(price);
  const parsedAmount = parsePositiveUnits(amount);

  if (!market) return res.status(400).json({ error: "asset must be a 1-32 character ASCII market symbol" });
  if (typeof isBuy !== "boolean") return res.status(400).json({ error: "isBuy must be a boolean" });
  if (parsedPrice === null || parsedAmount === null) {
    return res.status(400).json({ error: "price and amount must be positive decimal strings with at most 18 decimal places" });
  }

  try {
    const tx = await orderBook.placeOrder(market, isBuy ? 0 : 1, parsedPrice, parsedAmount);
    const receipt = await tx.wait();
    if (!receipt || receipt.status !== 1) {
      return res.status(502).json({ error: "Order transaction was not confirmed successfully" });
    }
    res.status(201).json({ transactionHash: receipt.hash, status: receipt.status });
  } catch {
    res.status(502).json({ error: "Order transaction failed" });
  }
});

app.post("/orders/:id/cancel", async (req, res) => {
  if (!orderBook || !signer) return res.status(503).json({ error: "Orderbook or signer is not configured" });
  const orderId = parseOrderId(req.params.id);
  if (orderId === null) return res.status(400).json({ error: "Invalid order ID" });

  try {
    const tx = await orderBook.cancelOrder(orderId);
    const receipt = await tx.wait();
    if (!receipt || receipt.status !== 1) {
      return res.status(502).json({ error: "Cancellation transaction was not confirmed successfully" });
    }
    res.json({ transactionHash: receipt.hash, status: receipt.status });
  } catch {
    res.status(502).json({ error: "Cancellation transaction failed; verify that the order exists and belongs to the configured signer" });
  }
});

if (orderBook) {
  orderBook.on("OrderPlaced", (id, trader, market, side, price, amount) => {
    console.log("OrderPlaced", { id: id.toString(), trader, market, side: Number(side), price: price.toString(), amount: amount.toString() });
  });
  orderBook.on("OrderCancelled", (id, trader) => console.log("OrderCancelled", { id: id.toString(), trader }));
}

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535");
}
app.listen(port, () => console.log(`Backend listening on :${port}`));
