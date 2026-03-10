// web3/abis.js — ABI контрактов (минимальный набор методов для UI)

export const TOKEN_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function transfer(address to, uint256 amount) returns (bool)",
];

export const DEX_ABI = [
  "function token() view returns (address)",
  "function reserveETH() view returns (uint256)",
  "function reserveToken() view returns (uint256)",
  "function getReserves() view returns (uint256 ethRes, uint256 tokenRes)",
  "function getPrice() view returns (uint256)",
  "function getTokenAmountForETH(uint256 ethIn) view returns (uint256)",
  "function getETHAmountForToken(uint256 tokenIn) view returns (uint256)",
  "function swapETHForToken(uint256 minTokenOut) payable",
  "function swapTokenForETH(uint256 tokenIn, uint256 minETHOut)",
  "function addLiquidity(uint256 tokenAmount) payable",
  "event SwapETHForToken(address indexed user, uint256 ethIn, uint256 tokenOut)",
  "event SwapTokenForETH(address indexed user, uint256 tokenIn, uint256 ethOut)",
];
