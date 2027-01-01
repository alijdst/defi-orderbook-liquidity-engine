// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "forge-std/Test.sol";
import "../contracts/MockERC20.sol";
import "../contracts/LiquidityPool.sol";

contract LiquidityPoolTest is Test {
    MockERC20 token;
    LiquidityPool pool;
    address alice = address(0xA11CE);
    function setUp() public {
        token = new MockERC20();
        pool = new LiquidityPool(address(token));
        token.mint(alice, 1000 ether);
    }
    function testDepositAndWithdraw() public {
        vm.startPrank(alice);
        token.approve(address(pool), 500 ether);
        pool.deposit(500 ether);
        assertEq(pool.deposits(alice), 500 ether);
        assertEq(pool.totalDeposits(), 500 ether);
        pool.withdraw(125 ether);
        assertEq(pool.deposits(alice), 375 ether);
        assertEq(token.balanceOf(alice), 625 ether);
        vm.stopPrank();
    }
    function testWithdrawCannotExceedDeposit() public {
        vm.prank(alice); vm.expectRevert("insufficient deposit"); pool.withdraw(1 ether);
    }
    function testRejectsZeroDeposit() public {
        vm.prank(alice); vm.expectRevert("zero amount"); pool.deposit(0);
    }
}
