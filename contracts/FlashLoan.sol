//SPDX-License-Identifier: MIT
pragma solidity ^0.8.10;

import "hardhat/console.sol";

import {IUniswapV2Pair} from "@uniswap/v2-core/contracts/interfaces/IUniswapV2Pair.sol";
import {IUniswapV2Router02} from "@uniswap/v2-periphery/contracts/interfaces/IUniswapV2Router02.sol";
import {ISwapRouter} from "@uniswap/v3-periphery/contracts/interfaces/ISwapRouter.sol";
import {IUniswapV3Pool} from "@uniswap/v3-core/contracts/interfaces/IUniswapV3Pool.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {TransferHelper} from "@uniswap/v3-periphery/contracts/libraries/TransferHelper.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {SafeMath} from "@openzeppelin/contracts/utils/math/SafeMath.sol";

contract FlashLoan {
    using SafeERC20 for IERC20;
    using SafeMath for uint256;

    IUniswapV2Router02 constant pancakeSwapV2 =
        IUniswapV2Router02(0x10ED43C718714eb63d5aA57B78B54704E256024E);
    IUniswapV2Router02 constant uniswapV2 =
        IUniswapV2Router02(0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D);

    address currentSwappingToken;
    struct FlashCallData {
        address[] path;
        SwapPool[] pools;
        uint256 amount;
    }

    constructor() payable {}

    struct SwapPool {
        bool isV3;
        address poolAddress;
    }

    function flashloanRequest(
        address[] memory path,
        SwapPool[] memory pools,
        address flashPool,
        uint256 amount
    ) external {
        require(
            path.length > 0 && pools.length == path.length,
            "invalid lengths"
        );
        address firstToken = path[0];

        IUniswapV3Pool pool = IUniswapV3Pool(flashPool);
        bool borrowFirst = pool.token0() == firstToken;

        console.log("INITIALLY");
        for (uint256 i = 0; i < pools.length; i++) {
            console.log(IERC20(address(path[i])).balanceOf(address(this)));
        }
        console.log("INITIALLY END");

        console.log("AMOUNT: ", amount);
        pool.flash(
            address(this),
            // borrowFirst ? amount : 0,
            // borrowFirst ? 0 : amount,
            borrowFirst ? 1 : 0,
            borrowFirst ? 0 : 1,
            abi.encode(
                FlashCallData({path: path, pools: pools, amount: amount})
            )
        );
    }

    function uniswapV3FlashCallback(
        uint fee0,
        uint fee1,
        bytes calldata data
    ) external {
        // require(msg.sender == address(pool), "noth authorized");
        console.log("IN falsh callback");
        FlashCallData memory decoded = abi.decode(data, (FlashCallData));

        uint256 amountOfCurrentToken = decoded.amount;
        address tokenIn;
        address tokenOut;
        SwapPool memory poolData;
        IUniswapV3Pool _pool;

        // for (uint256 i = 0; i < decoded.pools.length; i++) {
        //     poolData = decoded.pools[i];
        //     (, int24 tick, , , , , ) = IUniswapV3Pool(poolData.poolAddress)
        //         .slot0();
        //     console.logInt(tick);
        // }

        //Initialize
        for (uint256 i = 0; i < decoded.pools.length; i++) {
            poolData = decoded.pools[i];

            tokenIn = decoded.path[i];
            tokenOut = i == decoded.pools.length - 1
                ? decoded.path[0]
                : decoded.path[i + 1];
            console.log(tokenIn, "->", tokenOut);

            if (!poolData.isV3) {
                amountOfCurrentToken = swapV2uniswap(
                    tokenIn,
                    tokenOut,
                    amountOfCurrentToken
                );
                continue;
            }

            _pool = IUniswapV3Pool(poolData.poolAddress);

            bool zfo = _pool.token0() == tokenIn;

            console.log("SWAPPING");
            _pool.swap(
                address(this),
                zfo,
                int256(amountOfCurrentToken),
                zfo ? MIN_SQRT_RATIO + 1 : MAX_SQRT_RATIO - 1,
                abi.encode(
                    SwapCallbackData({
                        path: abi.encode(tokenIn, tokenOut),
                        payer: address(this)
                    })
                )
            );

            amountOfCurrentToken = IERC20(tokenOut).balanceOf(address(this));
        }
        for (uint256 i = 0; i < decoded.pools.length; i++) {
            poolData = decoded.pools[i];
            (, int24 tick, , , , , ) = IUniswapV3Pool(poolData.poolAddress)
                .slot0();
            console.logInt(tick);
        }

        if (fee0 > 0) {
            console.log("WTF", decoded.amount + fee0);
            TransferHelper.safeTransfer(
                decoded.path[0],
                address(msg.sender),
                decoded.amount + fee0
            );
        } else {
            console.log("WTF", decoded.amount + fee1);
            TransferHelper.safeTransfer(
                decoded.path[0],
                address(msg.sender),
                decoded.amount + fee1
            );
        }

        uint256 balance = IERC20(decoded.path[0]).balanceOf(address(this));
        console.log("END", balance);

        // TransferHelper.safeTransfer(decoded.path[0], decoded.caller, balance);
    }

    function pancakeV3FlashCallback(
        uint fee0,
        uint fee1,
        bytes calldata data
    ) external {
        // require(msg.sender == address(pool), "noth authorized");
        console.log("IN falsh callback");
        FlashCallData memory decoded = abi.decode(data, (FlashCallData));

        uint256 amountOfCurrentToken = decoded.amount;
        address tokenIn;
        address tokenOut;
        SwapPool memory poolData;
        IUniswapV3Pool _pool;

        //Initialize
        for (uint256 i = 0; i < decoded.pools.length; i++) {
            poolData = decoded.pools[i];
            tokenIn = decoded.path[i];
            tokenOut = i == decoded.pools.length - 1
                ? decoded.path[0]
                : decoded.path[i + 1];
            console.log(tokenIn, "->", tokenOut);

            if (!poolData.isV3) {
                amountOfCurrentToken = swapV2pancakeSwap(
                    tokenIn,
                    tokenOut,
                    amountOfCurrentToken
                );
                continue;
            }

            _pool = IUniswapV3Pool(poolData.poolAddress);

            bool zfo = _pool.token0() == tokenIn;

            console.log("SWAPPING");
            _pool.swap(
                address(this),
                zfo,
                int256(amountOfCurrentToken),
                zfo ? MIN_SQRT_RATIO + 1 : MAX_SQRT_RATIO - 1,
                abi.encode(
                    SwapCallbackData({
                        path: abi.encode(tokenIn, tokenOut),
                        payer: address(this)
                    })
                )
            );

            amountOfCurrentToken = IERC20(tokenOut).balanceOf(address(this));
        }

        if (fee0 > 0) {
            console.log("WTF", decoded.amount + fee0);
            TransferHelper.safeTransfer(
                decoded.path[0],
                address(msg.sender),
                decoded.amount + fee0
            );
        } else {
            console.log("WTF", decoded.amount + fee1);
            TransferHelper.safeTransfer(
                decoded.path[0],
                address(msg.sender),
                decoded.amount + fee1
            );
        }

        uint256 balance = IERC20(decoded.path[0]).balanceOf(address(this));
        console.log("END", balance);

        // TransferHelper.safeTransfer(decoded.path[0], decoded.caller, balance);
    }

    function swapV2pancakeSwap(
        address tokenIn,
        address tokenOut,
        uint256 amount
    ) private returns (uint256) {
        uint deadline = block.timestamp + 30;

        address[] memory path = new address[](2);
        path[0] = tokenIn;
        path[1] = tokenOut;

        TransferHelper.safeApprove(path[0], address(pancakeSwapV2), amount);

        console.log("MIB", IERC20(tokenIn).balanceOf(address(this)));

        console.log("ATP", uint256(amount));
        uint256 swap_amount_out = pancakeSwapV2.swapExactTokensForTokens({
            amountIn: amount,
            amountOutMin: 0,
            path: path,
            to: address(this),
            deadline: deadline
        })[1];

        console.log("SAO", swap_amount_out);
        console.log("MOA", IERC20(tokenOut).balanceOf(address(this)));
        return swap_amount_out;
    }

    function swapV2uniswap(
        address tokenIn,
        address tokenOut,
        uint256 amount
    ) private returns (uint256) {
        uint deadline = block.timestamp + 30;

        address[] memory path = new address[](2);
        path[0] = tokenIn;
        path[1] = tokenOut;

        TransferHelper.safeApprove(path[0], address(uniswapV2), amount);

        console.log("MIB", IERC20(tokenIn).balanceOf(address(this)));

        console.log("ATP", uint256(amount));
        uint256 swap_amount_out = uniswapV2.swapExactTokensForTokens({
            amountIn: amount,
            amountOutMin: 0,
            path: path,
            to: address(this),
            deadline: deadline
        })[1];

        console.log("SAO", swap_amount_out);
        console.log("MOA", IERC20(tokenOut).balanceOf(address(this)));
        return swap_amount_out;
    }

    struct SwapCallbackData {
        bytes path;
        address payer;
    }

    uint160 internal constant MIN_SQRT_RATIO = 4295128739;
    /// @dev The maximum value that can be returned from #getSqrtRatioAtTick. Equivalent to getSqrtRatioAtTick(MAX_TICK)
    uint160 internal constant MAX_SQRT_RATIO =
        1461446703485210103287273052203988822378723970342;

    function uniswapV3SwapCallback(
        int256 amount0Delta,
        int256 amount1Delta,
        bytes calldata data
    ) external {
        SwapCallbackData memory decoded = abi.decode(data, (SwapCallbackData));

        (address tokenIn, address tokenOut) = abi.decode(
            decoded.path,
            (address, address)
        );
        console.log("POB", IERC20(tokenOut).balanceOf(msg.sender));
        console.log("MIB", IERC20(tokenIn).balanceOf(address(this)));

        int256 amountToPay = amount0Delta > 0 ? amount0Delta : amount1Delta;
        console.log("ATP", uint256(amountToPay));
        console.log("MOA", IERC20(tokenOut).balanceOf(address(this)));
        console.log("POA", IERC20(tokenOut).balanceOf(msg.sender));

        // Pay the pool the owed token amount
        TransferHelper.safeTransfer(tokenIn, msg.sender, uint256(amountToPay));

        console.log("MOA", IERC20(tokenOut).balanceOf(address(this)));
    }

    function pancakeV3SwapCallback(
        int256 amount0Delta,
        int256 amount1Delta,
        bytes calldata data
    ) external {
        SwapCallbackData memory decoded = abi.decode(data, (SwapCallbackData));

        (address tokenIn, address tokenOut) = abi.decode(
            decoded.path,
            (address, address)
        );
        console.log("MIB", IERC20(tokenIn).balanceOf(address(this)));

        int256 amountToPay = amount0Delta > 0 ? amount0Delta : amount1Delta;
        console.log("ATP", uint256(amountToPay));
        TransferHelper.safeTransfer(tokenIn, msg.sender, uint256(amountToPay));
        console.log("MOA", IERC20(tokenOut).balanceOf(address(this)));
        console.log("POA", IERC20(tokenOut).balanceOf(msg.sender));
    }

    function swapWithPoolAddressV3(
        address tokenIn,
        address tokenOut,
        address poolAddress,
        uint256 amountIn
    ) external {
        console.log("INITIALIZING POOL");

        IUniswapV3Pool _pool = IUniswapV3Pool(poolAddress);

        console.log("FPI", IERC20(tokenIn).balanceOf(poolAddress));
        console.log("FPO", IERC20(tokenOut).balanceOf(poolAddress));
        console.log("AMI", amountIn);

        bool zfo = tokenIn == _pool.token0();
        console.log("ZFO", zfo);

        _pool.swap(
            address(this),
            zfo,
            int256(amountIn),
            zfo ? MIN_SQRT_RATIO + 1 : MAX_SQRT_RATIO - 1,
            abi.encode(
                SwapCallbackData({
                    path: abi.encode(tokenIn, tokenOut),
                    payer: address(this)
                })
            )
        );
    }
}
