// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title DemoToken — учебный ERC20-токен для вебинара
/// @notice Токен с фиксированным начальным запасом и возможностью минта owner'ом
contract DemoToken is ERC20, Ownable {
    uint8 private constant _DECIMALS = 18;

    constructor(
        string memory name,
        string memory symbol,
        uint256 initialSupply
    ) ERC20(name, symbol) Ownable(msg.sender) {
        // Минтим начальный запас деплоеру
        _mint(msg.sender, initialSupply * 10 ** _DECIMALS);
    }

    /// @notice Только owner может выпускать новые токены
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}
