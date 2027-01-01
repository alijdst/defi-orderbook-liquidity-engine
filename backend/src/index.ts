import "dotenv/config";
import express from "express";
import { Contract, JsonRpcProvider, Wallet, isAddress, parseUnits } from "ethers";

const app = express();
app.use(express.json());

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
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : "RPC request failed" });
  }
});

app.get("/pool/balance/:address", async (req, res) => {
  if (!pool || !token) return res.status(503).json({ error: "Pool/token address is not configured" });
  if (!isAddress(req.params.address)) return res.status(400).json({ error: "Invalid address" });
  try {
    const [balance, decimals] = await Promise.all([pool.deposits(req.params.address), token.decimals()]);
    res.json({ address: req.params.address, balance: balance.toString(), decimals: Number(decimals) });
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : "RPC request failed" });
  }
});

app.post("/orders", async (req, res) => {
  if (!orderBook || !signer) return res.status(503).json({ error: "Orderbook or signer is not configured" });
  const { asset, isBuy, price, amount } = req.body ?? {};
  if (typeof asset !== "string" || !asset.trim() || typeof isBuy !== "boolean") {
    return res.status(400).json({ error: "asset and boolean isBuy are required" });
  }
  if (!/^\d+(\.\d+)?$/.test(String(price)) || !/^\d+(\.\d+)?$/.test(String(amount)) ||
      Number(price) <= 0 || Number(amount) <= 0) {
    return res.status(400).json({ error: "price and amount must be positive decimal strings" });
  }
  try {
    const market = "0x" + Buffer.from(asset.trim().toUpperCase()).toString("hex").padEnd(64, "0").slice(0, 64);
    const tx = await orderBook.placeOrder(market, isBuy ? 0 : 1, parseUnits(String(price), 18), parseUnits(String(amount), 18));
    const receipt = await tx.wait();
    res.status(201).json({ transactionHash: receipt.hash, status: receipt.status });
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : "Transaction failed" });
  }
});

app.post("/orders/:id/cancel", async (req, res) => {
  if (!orderBook || !signer) return res.status(503).json({ error: "Orderbook or signer is not configured" });
  if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ error: "Invalid order id" });
  try {
    const tx = await orderBook.cancelOrder(BigInt(req.params.id));
    const receipt = await tx.wait();
    res.json({ transactionHash: receipt.hash, status: receipt.status });
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : "Transaction failed" });
  }
});

if (orderBook) {
  orderBook.on("OrderPlaced", (id, trader, market, side, price, amount) => {
    console.log("OrderPlaced", { id: id.toString(), trader, market, side: Number(side), price: price.toString(), amount: amount.toString() });
  });
  orderBook.on("OrderCancelled", (id, trader) => console.log("OrderCancelled", { id: id.toString(), trader }));
}

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`Backend listening on :${port}`));
