# Architecture

## Components

1. **MockERC20** is a deliberately simplified ERC-20-like token used for deterministic local development. Its mint function is unrestricted.
2. **LiquidityPool** holds the demo token and maintains per-account deposit balances. Withdrawals are limited to the caller's recorded balance.
3. **OrderBook** stores limit-order metadata and emits events. It does not custody assets or match orders.
4. **Backend API** uses ethers.js to read contract state and submit transactions through one configured signer. It subscribes to order events and writes them to the process log.

## Typical local flow

1. Deploy MockERC20, LiquidityPool, and OrderBook to Anvil.
2. Configure the deployed addresses and local development signer in backend/.env.
3. Start the API and check GET /health.
4. Submit an order through POST /orders.
5. Observe OrderPlaced in the backend logs and read the next order ID.
6. Cancel an order using the same signer that created it.

## Input handling

- Market symbols are normalized to uppercase and restricted to 1–32 ASCII characters from the supported symbol set before being encoded as bytes32. This prevents silent truncation.
- Price and amount must be positive decimal strings with no more than 18 fractional digits. They use the demo's fixed 18-decimal convention and are checked against uint256 bounds.
- Order IDs are validated as decimal uint256 values before being passed to ethers.js.
- The JSON request body is size-limited, and the configured API port is validated at startup.

## Trust boundaries and limitations

- The API signer is a single configured key. This is not a user-wallet, authenticated, or multi-tenant signing architecture. Do not expose the demo API publicly; callers can trigger transactions from the configured signer.
- Cancellation is restricted by the contract to the original order creator, so the configured signer can cancel only orders it created.
- The mock token's mint function is unrestricted and must never be used as a production token.
- The pool is a minimal demonstration and has not been reviewed for adversarial token behavior. It is not intended to hold real assets.
- Orders are metadata only; no escrow, settlement, matching, price-time priority, partial fills, margin, liquidation, or oracle validation is implemented.
- The event listener is a process-level subscription, not a durable event indexer. Production systems need restart-safe block cursors, confirmations, reorganization handling, retries, and persistent storage.
- No audit or formal verification has been performed.
