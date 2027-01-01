// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "forge-std/Test.sol";
import "../contracts/OrderBook.sol";

contract OrderBookTest is Test {
    OrderBook book;
    address alice = address(0xA11CE);
    address bob = address(0xB0B);
    function setUp() public { book = new OrderBook(); }
    function testPlaceOrderStoresFieldsAndIncrementsId() public {
        vm.prank(alice);
        uint256 id = book.placeOrder(bytes32("ETH-USD"), OrderBook.Side.Buy, 2500e18, 1e18);
        assertEq(id, 1);
        assertEq(book.nextOrderId(), 2);
        OrderBook.Order memory o = book.getOrder(id);
        assertEq(o.trader, alice);
        assertEq(o.market, bytes32("ETH-USD"));
        assertEq(uint256(o.side), uint256(OrderBook.Side.Buy));
        assertEq(o.price, 2500e18);
        assertEq(o.amount, 1e18);
        assertTrue(o.active);
    }
    function testOnlyOwnerCanCancel() public {
        vm.prank(alice);
        uint256 id = book.placeOrder(bytes32("BTC-USD"), OrderBook.Side.Sell, 60000e18, 1e17);
        vm.prank(bob);
        vm.expectRevert("not order owner");
        book.cancelOrder(id);
        vm.prank(alice);
        book.cancelOrder(id);
        assertFalse(book.getOrder(id).active);
    }
    function testCannotCancelTwice() public {
        vm.prank(alice);
        uint256 id = book.placeOrder(bytes32("BTC-USD"), OrderBook.Side.Buy, 60000e18, 1e17);
        vm.prank(alice); book.cancelOrder(id);
        vm.prank(alice); vm.expectRevert("order inactive"); book.cancelOrder(id);
    }
    function testRejectsInvalidOrder() public {
        vm.expectRevert("invalid values");
        book.placeOrder(bytes32("ETH-USD"), OrderBook.Side.Buy, 0, 1);
    }
}
