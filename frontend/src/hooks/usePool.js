// hooks/usePool.js — хук состояния пула DEX
import { useState, useEffect, useCallback } from "react";
import { loadPoolState } from "../web3/contracts.js";

export function usePool(provider, address) {
  const [poolState, setPoolState] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    if (!provider || !address) return;
    setLoading(true);
    setError(null);
    try {
      const state = await loadPoolState(provider, address);
      setPoolState(state);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [provider, address]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { poolState, loading, error, refresh };
}
