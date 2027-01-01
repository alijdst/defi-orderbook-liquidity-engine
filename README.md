# DeFi OrderBook & Liquidity Engine

A compact local-only DeFi demo with Solidity, Foundry tests, and a TypeScript/ethers.js backend.

> **Educational demo only.** This project is unaudited, is not production-ready, and must not be used with real funds.

## Architecture

- **MockERC20:** local development token with an unrestricted mint function.
- **LiquidityPool:** minimal deposit and withdrawal accounting for the demo token.
- **OrderBook:** stores limit-order metadata, allows the order creator to cancel, and emits events.
- **Backend:** Express API using ethers.js for contract reads and transactions, with process-level event listeners.

The project demonstrates smart-contract interaction and backend integration. It does not implement production order matching, asset escrow, settlement, margin, liquidation, or oracle pricing.

## Requirements

- Node.js 20+
- npm 9+
- Foundry (forge, cast, anvil)

## Quick start

1. Install the Foundry test library:
   forge install foundry-rs/forge-std --no-commit
2. Run the Solidity tests:
   forge test -vv
3. Start a local Anvil node in another terminal:
   anvil
4. Deploy to the local Anvil chain. The following is Anvil's publicly known first development key and is for local development only:
   PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
   forge script script/Deploy.s.sol:DeployScript --rpc-url http://127.0.0.1:8545 --broadcast
5. Copy .env.example to backend/.env, then fill in the deployed contract addresses and local signer key. From the backend directory:
   npm install
   npm run build
   npm test
   npm start

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /health | Checks RPC connectivity and reports chain ID and signer configuration. |
| GET | /orders/next-id | Reads the next order ID. |
| GET | /pool/balance/:address | Reads the address's recorded pool deposit balance. |
| POST | /orders | Submits a demo order transaction. |
| POST | /orders/:id/cancel | Cancels an order created by the configured signer. |

Example request for POST /orders:

    { "asset": "ETH-USD", "isBuy": true, "price": "2500", "amount": "0.1" }

The market symbol is encoded as a right-padded bytes32. Price and amount are decimal strings interpreted with a fixed 18-decimal convention. Symbols are limited to 1–32 ASCII characters matching letters, digits, dot, underscore, and hyphen.

## Environment

See .env.example:

- RPC_URL: JSON-RPC endpoint (defaults to local Anvil).
- PRIVATE_KEY: single backend transaction signer; optional for read-only endpoints.
- TOKEN_ADDRESS, POOL_ADDRESS, ORDERBOOK_ADDRESS: deployed contract addresses.
- PORT: API port (defaults to 3000).

## Important limitations

- The backend uses one configured signer for all write requests. It is **not** a user-wallet, authenticated, or multi-tenant architecture. Anyone who can reach the demo API may trigger transactions from that signer; keep it local and never expose it publicly.
- Cancellation succeeds only for an order owned by the configured signer.
- The mock token's mint function is unrestricted and must never be treated as a production asset.
- The pool uses simplified token interactions and has not been reviewed for adversarial token behavior.
- Orders are metadata only: there is no escrow, matching engine, settlement, partial fills, price-time priority, margin, liquidation, or oracle validation.
- Event listeners write to process logs only. They are not a durable indexer and do not handle restart-safe cursors, confirmations, chain reorganizations, or persistent storage.
- No security audit or formal verification has been performed.

## Project layout

- contracts/: Solidity contracts.
- test/: Foundry contract tests.
- script/: local deployment script.
- backend/src/: TypeScript API and input validation.
- docs/architecture.md: architecture and trust-boundary notes.

## License

MIT
