// scripts/seed.js — дополнительная настройка для тестового аккаунта
import { network } from "hardhat";

const TOKEN_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
const DEX_ADDRESS   = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
const TARGET        = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";

const TOKEN_ABI = [
  "function balanceOf(address) view returns (uint256)",
  "function mint(address to, uint256 amount)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function symbol() view returns (string)",
];
const DEX_ABI = [
  "function addLiquidity(uint256 tokenAmount) payable",
  "function getReserves() view returns (uint256, uint256)",
  "function getPrice() view returns (uint256)",
];

async function main() {
  const { ethers } = await network.connect();
  const [deployer] = await ethers.getSigners();

  const token = new ethers.Contract(TOKEN_ADDRESS, TOKEN_ABI, deployer);
  const dex   = new ethers.Contract(DEX_ADDRESS,   DEX_ABI,   deployer);
  const symbol = await token.symbol();

  console.log("Target:", TARGET);
  console.log("Deployer:", deployer.address);

  // Минтим 50 000 токенов на аккаунт (для тестов свопов)
  const mintAmt = ethers.parseUnits("50000", 18);
  await (await token.mint(TARGET, mintAmt)).wait();
  console.log(`Minted 50 000 ${symbol} → ${TARGET}`);

  // Добавляем больше ликвидности в пул: ещё 9 ETH + 9000 DMT
  // (чтобы пул стал 10 ETH / 10 000 DMT — удобные числа)
  const addETH   = ethers.parseEther("9.0");
  const addToken = ethers.parseUnits("9000", 18);
  await (await token.approve(DEX_ADDRESS, addToken)).wait();
  await (await dex.addLiquidity(addToken, { value: addETH })).wait();
  console.log("Added 9 ETH + 9 000 DMT liquidity");

  // Итог
  const [ethRes, tokenRes] = await dex.getReserves();
  const price = await dex.getPrice();
  const tokenBal = await token.balanceOf(TARGET);
  const ethBal   = await ethers.provider.getBalance(TARGET);

  console.log("\n=== Pool state ===");
  console.log("ETH reserve:  ", ethers.formatEther(ethRes), "ETH");
  console.log("Token reserve:", ethers.formatUnits(tokenRes, 18), symbol);
  console.log("Price:  1 ETH =", ethers.formatUnits(price, 18), symbol);
  console.log("\n=== Target balances ===");
  console.log("ETH:  ", ethers.formatEther(ethBal), "ETH");
  console.log(symbol + ":", ethers.formatUnits(tokenBal, 18), symbol);
}

main().catch(e => { console.error(e); process.exit(1); });
