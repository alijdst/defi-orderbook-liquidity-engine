# Architecture

## Components

1. **MockERC20** is a deliberately simplified ERC-20-like token used to make local tests deterministic.
2. **LiquidityPool** holds the mock token and maintains per-account deposit balances. A withdrawal is limited to the caller's recorded balance.
3. **OrderBook** stores limit-order metadata and emits events. It does not custody order assets and does not match orders.
4. **Backend API** uses ethers.js to read contract state and submit transactions through a configured signer. It also subscribes to order events and writes them to the process log.

## Typical local flow

1. Deploy MockERC20, LiquidityPool, and OrderBook to Anvil.
2. Set the three contract addresses in backend/.env.
3. Start the API and check GET /health.
4. Submit an order through POST /orders.
5. Observe OrderPlaced in the backend logs and read the next order ID.
6. Cancel an order using the same signer that created it.

## Trust boundaries and limitations

- The API signer is a single configured key; this is not a user-wallet or multi-tenant signing architecture.
- The mock token's mint function is unrestricted and must never be used as a production token.
- The pool is a minimal demonstration and has not been reviewed for adversarial token behavior.
- Orders are metadata only; no escrow, settlement, matching, price-time priority, partial fills, margin, liquidation, or oracle validation is implemented.
- The event listener is a simple process-level subscription, not a durable event indexer. Production systems need restart-safe block cursors, confirmations, reorg handling, retries, and persistent storage.
- No audit or formal verification has been performed.
