// web3/contracts.js — создание инстансов контрактов и вспомогательные функции
import { Contract, formatUnits, parseUnits, parseEther, formatEther, MaxUint256 } from "ethers";
import { TOKEN_ABI, DEX_ABI } from "./abis.js";
import { CONTRACTS } from "./config.js";

export const SLIPPAGE_BPS = 50n; // 0.5% допустимый slippage

// ── Contract instances ──────────────────────────────────────────────────────

export function getTokenContract(signer) {
  return new Contract(CONTRACTS.TOKEN, TOKEN_ABI, signer);
}

export function getDexContract(signer) {
  return new Contract(CONTRACTS.DEX, DEX_ABI, signer);
}

// ── Read ────────────────────────────────────────────────────────────────────

/**
 * Загрузить текущее состояние: балансы, резервы, цену
 */
export async function loadPoolState(provider, address) {
  const token = new Contract(CONTRACTS.TOKEN, TOKEN_ABI, provider);
  const dex = new Contract(CONTRACTS.DEX, DEX_ABI, provider);

  const [
    tokenBalance,
    ethBalance,
    [ethRes, tokenRes],
    price,
    symbol,
  ] = await Promise.all([
    token.balanceOf(address),
    provider.getBalance(address),
    dex.getReserves(),
    dex.getPrice(),
    token.symbol(),
  ]);

  return {
    tokenBalance: formatUnits(tokenBalance, 18),
    ethBalance: formatEther(ethBalance),
    ethReserve: formatEther(ethRes),
    tokenReserve: formatUnits(tokenRes, 18),
    price: formatUnits(price, 18), // токенов за 1 ETH
    symbol,
  };
}

/**
 * Рассчитать ожидаемый выход для ETH → Token
 */
export async function quoteETHForToken(provider, ethAmount) {
  if (!ethAmount || Number(ethAmount) <= 0) return "0";
  const dex = new Contract(CONTRACTS.DEX, DEX_ABI, provider);
  const out = await dex.getTokenAmountForETH(parseEther(ethAmount));
  return formatUnits(out, 18);
}

/**
 * Рассчитать ожидаемый выход для Token → ETH
 */
export async function quoteTokenForETH(provider, tokenAmount) {
  if (!tokenAmount || Number(tokenAmount) <= 0) return "0";
  const dex = new Contract(CONTRACTS.DEX, DEX_ABI, provider);
  const out = await dex.getETHAmountForToken(parseUnits(tokenAmount, 18));
  return formatEther(out);
}

// ── Write ───────────────────────────────────────────────────────────────────

/**
 * Обменять ETH на токены
 * @param {Signer} signer
 * @param {string} ethAmount — количество ETH (строка)
 * @param {string} minTokenOut — минимальный выход токенов (строка)
 */
export async function swapETHForToken(signer, ethAmount, minTokenOut) {
  const dex = getDexContract(signer);
  const minOut = parseUnits(minTokenOut, 18);
  // Применяем slippage: уменьшаем minOut на SLIPPAGE_BPS
  const minOutWithSlippage = (minOut * (10000n - SLIPPAGE_BPS)) / 10000n;
  const tx = await dex.swapETHForToken(minOutWithSlippage, {
    value: parseEther(ethAmount),
  });
  return tx.wait();
}

/**
 * Обменять токены на ETH
 * @param {Signer} signer
 * @param {string} tokenAmount — количество токенов (строка)
 * @param {string} minETHOut — минимальный выход ETH (строка)
 */
export async function swapTokenForETH(signer, tokenAmount, minETHOut) {
  const token = getTokenContract(signer);
  const dex = getDexContract(signer);
  const tokenIn = parseUnits(tokenAmount, 18);
  const minOut = parseEther(minETHOut);
  const minOutWithSlippage = (minOut * (10000n - SLIPPAGE_BPS)) / 10000n;

  // Сначала approve
  const allowance = await token.allowance(await signer.getAddress(), CONTRACTS.DEX);
  if (allowance < tokenIn) {
    const approveTx = await token.approve(CONTRACTS.DEX, MaxUint256);
    await approveTx.wait();
  }

  const tx = await dex.swapTokenForETH(tokenIn, minOutWithSlippage);
  return tx.wait();
}
