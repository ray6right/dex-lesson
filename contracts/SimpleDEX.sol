// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title SimpleDEX — минимальный AMM-обменник ETH <-> ERC20
/// @notice Реализует формулу x * y = k (constant product)
/// @dev Упрощённая версия для обучения — без LP-токенов и комиссий
contract SimpleDEX is ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ─── State ─────────────────────────────────────────────────────────────────

    IERC20 public immutable token;

    uint256 public reserveETH;   // резерв ETH в пуле (wei)
    uint256 public reserveToken; // резерв токенов в пуле

    // ─── Events ────────────────────────────────────────────────────────────────

    event LiquidityAdded(
        address indexed provider,
        uint256 ethAmount,
        uint256 tokenAmount
    );

    event LiquidityRemoved(
        address indexed provider,
        uint256 ethAmount,
        uint256 tokenAmount
    );

    event SwapETHForToken(
        address indexed user,
        uint256 ethIn,
        uint256 tokenOut
    );

    event SwapTokenForETH(
        address indexed user,
        uint256 tokenIn,
        uint256 ethOut
    );

    // ─── Constructor ───────────────────────────────────────────────────────────

    constructor(address _token) {
        require(_token != address(0), "Zero address");
        token = IERC20(_token);
    }

    // ─── Liquidity ─────────────────────────────────────────────────────────────

    /// @notice Добавить ликвидность: ETH + токены в пропорции к текущим резервам
    /// @dev При первом добавлении принимает любые суммы
    function addLiquidity(uint256 tokenAmount) external payable nonReentrant {
        require(msg.value > 0, "ETH required");
        require(tokenAmount > 0, "Token amount required");

        if (reserveETH == 0 && reserveToken == 0) {
            // Первая ликвидность — инициализация пула
            reserveETH = msg.value;
            reserveToken = tokenAmount;
        } else {
            // Последующие — проверяем пропорцию
            uint256 expectedToken = (msg.value * reserveToken) / reserveETH;
            require(
                tokenAmount >= expectedToken,
                "Token amount below required ratio"
            );
            reserveETH += msg.value;
            reserveToken += tokenAmount;
        }

        // Переводим токены от провайдера ликвидности в контракт
        token.safeTransferFrom(msg.sender, address(this), tokenAmount);

        emit LiquidityAdded(msg.sender, msg.value, tokenAmount);
    }

    /// @notice Убрать всю ликвидность (упрощённо — только владелец пула)
    /// @dev В реальном AMM провайдеры получают LP-токены; здесь упрощение для урока
    function removeLiquidity(
        uint256 ethAmount,
        uint256 tokenAmount
    ) external nonReentrant {
        require(ethAmount <= reserveETH, "Not enough ETH in pool");
        require(tokenAmount <= reserveToken, "Not enough tokens in pool");

        reserveETH -= ethAmount;
        reserveToken -= tokenAmount;

        token.safeTransfer(msg.sender, tokenAmount);
        (bool ok, ) = msg.sender.call{value: ethAmount}("");
        require(ok, "ETH transfer failed");

        emit LiquidityRemoved(msg.sender, ethAmount, tokenAmount);
    }

    // ─── Swaps ─────────────────────────────────────────────────────────────────

    /// @notice Обменять ETH на токены
    /// @param minTokenOut минимальное количество токенов (защита от slippage)
    function swapETHForToken(
        uint256 minTokenOut
    ) external payable nonReentrant {
        require(msg.value > 0, "ETH required");
        require(reserveETH > 0 && reserveToken > 0, "Pool is empty");

        uint256 tokenOut = getTokenAmountForETH(msg.value);
        require(tokenOut >= minTokenOut, "Slippage: too little output");
        require(tokenOut < reserveToken, "Insufficient token reserve");

        reserveETH += msg.value;
        reserveToken -= tokenOut;

        token.safeTransfer(msg.sender, tokenOut);

        emit SwapETHForToken(msg.sender, msg.value, tokenOut);
    }

    /// @notice Обменять токены на ETH
    /// @param tokenIn количество токенов для обмена
    /// @param minETHOut минимальное количество ETH (защита от slippage)
    function swapTokenForETH(
        uint256 tokenIn,
        uint256 minETHOut
    ) external nonReentrant {
        require(tokenIn > 0, "Token amount required");
        require(reserveETH > 0 && reserveToken > 0, "Pool is empty");

        uint256 ethOut = getETHAmountForToken(tokenIn);
        require(ethOut >= minETHOut, "Slippage: too little output");
        require(ethOut < reserveETH, "Insufficient ETH reserve");

        reserveToken += tokenIn;
        reserveETH -= ethOut;

        token.safeTransferFrom(msg.sender, address(this), tokenIn);
        (bool ok, ) = msg.sender.call{value: ethOut}("");
        require(ok, "ETH transfer failed");

        emit SwapTokenForETH(msg.sender, tokenIn, ethOut);
    }

    // ─── Price Math (x * y = k) ────────────────────────────────────────────────

    /// @notice Сколько токенов получим за `ethIn` ETH?
    /// @dev Формула: dy = y * dx / (x + dx)  (из x*y = k)
    function getTokenAmountForETH(
        uint256 ethIn
    ) public view returns (uint256) {
        require(reserveETH > 0 && reserveToken > 0, "Pool is empty");
        // dy = reserveToken * ethIn / (reserveETH + ethIn)
        return (reserveToken * ethIn) / (reserveETH + ethIn);
    }

    /// @notice Сколько ETH получим за `tokenIn` токенов?
    /// @dev Формула: dx = x * dy / (y + dy)
    function getETHAmountForToken(
        uint256 tokenIn
    ) public view returns (uint256) {
        require(reserveETH > 0 && reserveToken > 0, "Pool is empty");
        // dx = reserveETH * tokenIn / (reserveToken + tokenIn)
        return (reserveETH * tokenIn) / (reserveToken + tokenIn);
    }

    /// @notice Текущая цена: сколько токенов стоит 1 ETH (в wei единицах токена)
    function getPrice() external view returns (uint256) {
        if (reserveETH == 0) return 0;
        return (reserveToken * 1e18) / reserveETH;
    }

    // ─── View ──────────────────────────────────────────────────────────────────

    /// @notice Текущие резервы пула
    function getReserves() external view returns (uint256 ethRes, uint256 tokenRes) {
        return (reserveETH, reserveToken);
    }
}
