# DeFi OrderBook & Liquidity Engine

A compact local-only DeFi demo with Solidity, Foundry tests, and a TypeScript/ethers.js backend.

> Educational demo only. Not audited, not production-ready, and not for real funds.

## Architecture
- MockERC20: local test token.
- LiquidityPool: deposit and withdraw token balances.
- OrderBook: create and cancel owner-controlled limit orders; emits events.
- Backend: Express API, ethers.js contract integration, and event listeners.

This project demonstrates contract interaction and event-driven backend integration. It does not implement production matching, margin, liquidation, or oracle pricing.

## Requirements
Node.js 20+, npm 9+, and Foundry (forge, cast, anvil).

## Quick start
1. Install Foundry's test library: `forge install foundry-rs/forge-std --no-commit`
2. Run tests: `forge test -vv`
3. Start Anvil in another terminal: `anvil`
4. Deploy locally using Anvil's first development key only on the local chain:
```bash
export PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
forge script script/Deploy.s.sol:DeployScript --rpc-url http://127.0.0.1:8545 --broadcast
```
5. Copy `.env.example` to `backend/.env`, fill in the printed contract addresses, then:
```bash
cd backend
npm install
npm run build
npm start
```

## API
- GET /health
- GET /orders/next-id
- GET /pool/balance/:address
- POST /orders with JSON: `{"asset":"ETH-USD","isBuy":true,"price":"2500","amount":"0.1"}`
- POST /orders/:id/cancel

## Environment
RPC_URL, PRIVATE_KEY (optional for read-only calls), TOKEN_ADDRESS, POOL_ADDRESS, ORDERBOOK_ADDRESS, PORT.

## Security limitations
The contracts intentionally use simplified accounting and token assumptions. There is no audit, access-control framework, reentrancy guard, fee model, matching engine, price oracle, leverage, or liquidation. Do not deploy with real assets. The Anvil private key above is publicly known and must never be used on a public network.

## Layout
contracts/ Solidity; test/ Foundry tests; script/ deployment; backend/src/ TypeScript API and event listener.

## License
MIT
