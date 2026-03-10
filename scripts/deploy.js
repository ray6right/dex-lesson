// scripts/deploy.js
// Деплой: DemoToken + SimpleDEX + добавление начальной ликвидности
// Использование: npx hardhat run scripts/deploy.js --network localhost

import { network } from "hardhat";

async function main() {
  const { ethers } = await network.connect();

  const [deployer] = await ethers.getSigners();
  console.log("Deployer:", deployer.address);
  console.log(
    "Balance:",
    ethers.formatEther(await ethers.provider.getBalance(deployer.address)),
    "ETH\n"
  );

  // 1. Деплоим ERC20-токен
  const DemoToken = await ethers.getContractFactory("DemoToken");
  const token = await DemoToken.deploy(
    "Demo Token", // name
    "DMT",        // symbol
    1_000_000     // initialSupply (1 million DMT)
  );
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log("DemoToken deployed:", tokenAddress);

  // 2. Деплоим DEX-контракт
  const SimpleDEX = await ethers.getContractFactory("SimpleDEX");
  const dex = await SimpleDEX.deploy(tokenAddress);
  await dex.waitForDeployment();
  const dexAddress = await dex.getAddress();
  console.log("SimpleDEX deployed:", dexAddress);

  // 3. Добавляем начальную ликвидность: 1 ETH : 1000 DMT
  const ethLiquidity = ethers.parseEther("1.0");
  const tokenLiquidity = ethers.parseUnits("1000", 18);

  // approve — разрешаем DEX тратить токены деплоера
  const approveTx = await token.approve(dexAddress, tokenLiquidity);
  await approveTx.wait();
  console.log("\nApproved tokens for DEX");

  // addLiquidity
  const addTx = await dex.addLiquidity(tokenLiquidity, { value: ethLiquidity });
  await addTx.wait();

  const [ethRes, tokenRes] = await dex.getReserves();
  console.log("Liquidity added!");
  console.log("  ETH reserve:", ethers.formatEther(ethRes), "ETH");
  console.log("  Token reserve:", ethers.formatUnits(tokenRes, 18), "DMT");

  const price = await dex.getPrice();
  console.log("\nCurrent price: 1 ETH =", ethers.formatUnits(price, 18), "DMT");

  console.log("\n=== Addresses for frontend ===");
  console.log(`TOKEN_ADDRESS=${tokenAddress}`);
  console.log(`DEX_ADDRESS=${dexAddress}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
