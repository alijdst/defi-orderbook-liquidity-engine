// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Minimal on-chain limit-order registry. Matching is out of scope.
contract OrderBook {
    enum Side { Buy, Sell }
    struct Order { address trader; bytes32 market; Side side; uint256 price; uint256 amount; bool active; }
    uint256 public nextOrderId = 1;
    mapping(uint256 => Order) private orders;
    event OrderPlaced(uint256 indexed orderId, address indexed trader, bytes32 indexed market, Side side, uint256 price, uint256 amount);
    event OrderCancelled(uint256 indexed orderId, address indexed trader);

    function placeOrder(bytes32 market, Side side, uint256 price, uint256 amount) external returns (uint256 orderId) {
        require(market != bytes32(0), "invalid market");
        require(price > 0 && amount > 0, "invalid values");
        orderId = nextOrderId++;
        orders[orderId] = Order(msg.sender, market, side, price, amount, true);
        emit OrderPlaced(orderId, msg.sender, market, side, price, amount);
    }
    function cancelOrder(uint256 orderId) external {
        Order storage order = orders[orderId];
        require(order.active, "order inactive");
        require(order.trader == msg.sender, "not order owner");
        order.active = false;
        emit OrderCancelled(orderId, msg.sender);
    }
    function getOrder(uint256 orderId) external view returns (Order memory) {
        require(orders[orderId].trader != address(0), "order not found");
        return orders[orderId];
    }
}
