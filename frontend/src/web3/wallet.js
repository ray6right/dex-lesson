// web3/wallet.js — подключение MetaMask и переключение сети
import { BrowserProvider } from "ethers";
import { HARDHAT_CHAIN_ID, HARDHAT_NETWORK } from "./config.js";

/**
 * Подключить MetaMask.
 * Возвращает { provider, signer, address } или бросает ошибку.
 */
export async function connectWallet() {
  if (!window.ethereum) {
    throw new Error("MetaMask не найден. Установите MetaMask.");
  }

  // Запрашиваем доступ к аккаунтам
  await window.ethereum.request({ method: "eth_requestAccounts" });

  // Убеждаемся что сеть — Hardhat local
  await ensureHardhatNetwork();

  const provider = new BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  const address = await signer.getAddress();

  return { provider, signer, address };
}

/**
 * Переключить MetaMask на локальную сеть Hardhat.
 * Если сети нет — добавляем её.
 */
export async function ensureHardhatNetwork() {
  const chainId = await window.ethereum.request({ method: "eth_chainId" });
  if (parseInt(chainId, 16) === HARDHAT_CHAIN_ID) return;

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: HARDHAT_NETWORK.chainId }],
    });
  } catch (err) {
    // Код 4902 = сеть не добавлена в MetaMask
    if (err.code === 4902) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [HARDHAT_NETWORK],
      });
    } else {
      throw err;
    }
  }
}

/**
 * Сократить адрес для отображения: 0x1234...abcd
 */
export function shortAddress(addr) {
  if (!addr) return "";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}
