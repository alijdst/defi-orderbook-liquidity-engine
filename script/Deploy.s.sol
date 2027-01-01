// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "forge-std/Script.sol";
import "../contracts/MockERC20.sol";
import "../contracts/LiquidityPool.sol";
import "../contracts/OrderBook.sol";

contract DeployScript is Script {
    function run() external {
        uint256 key = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(key);
        MockERC20 token = new MockERC20();
        LiquidityPool pool = new LiquidityPool(address(token));
        OrderBook book = new OrderBook();
        token.mint(vm.addr(key), 1_000_000 ether);
        vm.stopBroadcast();
        console2.log("MockERC20:", address(token));
        console2.log("LiquidityPool:", address(pool));
        console2.log("OrderBook:", address(book));
    }
}
