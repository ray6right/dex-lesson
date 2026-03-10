// hooks/useWallet.js — хук управления кошельком
import { useState, useCallback, useEffect } from "react";
import { BrowserProvider } from "ethers";
import { connectWallet, shortAddress } from "../web3/wallet.js";

export function useWallet() {
  const [address, setAddress] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(null);

  const connect = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      const result = await connectWallet();
      setAddress(result.address);
      setProvider(result.provider);
      setSigner(result.signer);
    } catch (err) {
      setError(err.message);
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setAddress(null);
    setProvider(null);
    setSigner(null);
  }, []);

  // Слушаем смену аккаунта в MetaMask
  useEffect(() => {
    if (!window.ethereum) return;
    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        disconnect();
      } else if (address && accounts[0].toLowerCase() !== address.toLowerCase()) {
        // Аккаунт сменился — переподключаем
        connect();
      }
    };
    window.ethereum.on("accountsChanged", handleAccountsChanged);
    return () => window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
  }, [address, connect, disconnect]);

  return {
    address,
    provider,
    signer,
    connecting,
    error,
    connect,
    disconnect,
    shortAddress: address ? shortAddress(address) : null,
    isConnected: !!address,
  };
}
