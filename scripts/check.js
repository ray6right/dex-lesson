// scripts/check.js — проверка состояния пула
import { network } from "hardhat";

const DEX_ABI = [
  "function getReserves() view returns (uint256, uint256)",
  "function getTokenAmountForETH(uint256) view returns (uint256)",
  "function getETHAmountForToken(uint256) view returns (uint256)",
  "function getPrice() view returns (uint256)",
];

async function main() {
  const { ethers } = await network.connect();
  const dex = new ethers.Contract(
    "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512", DEX_ABI, ethers.provider
  );

  const [ethRes, tokenRes] = await dex.getReserves();
  const price = await dex.getPrice();

  console.log("=== Pool state ===");
  console.log("ETH:  ", ethers.formatEther(ethRes));
  console.log("DMT:  ", ethers.formatUnits(tokenRes, 18));
  console.log("Price: 1 ETH =", ethers.formatUnits(price, 18), "DMT");

  // Сколько токенов получим за разные суммы ETH
  console.log("\n=== Swap quotes (ETH → DMT) ===");
  for (const e of ["0.1", "0.5", "1.0", "2.0", "5.0"]) {
    const out = await dex.getTokenAmountForETH(ethers.parseEther(e));
    const slip = (1 - Number(ethers.formatUnits(out, 18)) / (Number(e) * Number(ethers.formatUnits(price, 18)))) * 100;
    console.log(`  ${e} ETH → ${Number(ethers.formatUnits(out, 18)).toFixed(2)} DMT  (slippage ~${slip.toFixed(1)}%)`);
  }
}

main().catch(e => { console.error(e); process.exit(1); });
