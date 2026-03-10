// web3/config.js — адреса контрактов
// После деплоя замените на реальные адреса из вывода deploy.js

export const CONTRACTS = {
  TOKEN: import.meta.env.VITE_TOKEN_ADDRESS || "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  DEX:   import.meta.env.VITE_DEX_ADDRESS   || "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
};

export const HARDHAT_CHAIN_ID = 31337;
export const HARDHAT_NETWORK = {
  chainId: "0x7A69", // 31337 в hex
  chainName: "Hardhat Local",
  rpcUrls: ["http://127.0.0.1:8545"],
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
};
