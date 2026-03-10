// components/SwapPanel.jsx — панель обмена токенов
import { useState, useEffect, useCallback } from "react";
import { quoteETHForToken, quoteTokenForETH, swapETHForToken, swapTokenForETH } from "../web3/contracts.js";

const DIRECTIONS = {
  ETH_TO_TOKEN: "ETH_TO_TOKEN",
  TOKEN_TO_ETH: "TOKEN_TO_ETH",
};

export function SwapPanel({ provider, signer, symbol, onSwapSuccess }) {
  const [direction, setDirection] = useState(DIRECTIONS.ETH_TO_TOKEN);
  const [inputAmount, setInputAmount] = useState("");
  const [outputAmount, setOutputAmount] = useState("");
  const [quoting, setQuoting] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [txHash, setTxHash] = useState(null);
  const [error, setError] = useState(null);

  const isETHtoToken = direction === DIRECTIONS.ETH_TO_TOKEN;
  const inputLabel = isETHtoToken ? "ETH" : (symbol || "DMT");
  const outputLabel = isETHtoToken ? (symbol || "DMT") : "ETH";

  // Квотирование — пересчитываем выход при изменении ввода
  const fetchQuote = useCallback(async () => {
    if (!provider || !inputAmount || Number(inputAmount) <= 0) {
      setOutputAmount("");
      return;
    }
    setQuoting(true);
    try {
      const out = isETHtoToken
        ? await quoteETHForToken(provider, inputAmount)
        : await quoteTokenForETH(provider, inputAmount);
      setOutputAmount(Number(out).toFixed(6));
    } catch {
      setOutputAmount("Ошибка");
    } finally {
      setQuoting(false);
    }
  }, [provider, inputAmount, isETHtoToken]);

  useEffect(() => {
    const t = setTimeout(fetchQuote, 400);
    return () => clearTimeout(t);
  }, [fetchQuote]);

  const handleFlip = () => {
    setDirection((d) =>
      d === DIRECTIONS.ETH_TO_TOKEN
        ? DIRECTIONS.TOKEN_TO_ETH
        : DIRECTIONS.ETH_TO_TOKEN
    );
    setInputAmount("");
    setOutputAmount("");
    setError(null);
    setTxHash(null);
  };

  const handleSwap = async () => {
    if (!signer || !inputAmount || !outputAmount) return;
    setSwapping(true);
    setError(null);
    setTxHash(null);
    try {
      let receipt;
      if (isETHtoToken) {
        receipt = await swapETHForToken(signer, inputAmount, outputAmount);
      } else {
        receipt = await swapTokenForETH(signer, inputAmount, outputAmount);
      }
      setTxHash(receipt.hash);
      setInputAmount("");
      setOutputAmount("");
      onSwapSuccess?.();
    } catch (err) {
      const msg = err?.reason || err?.message || "Транзакция отклонена";
      setError(msg.length > 100 ? msg.slice(0, 100) + "..." : msg);
    } finally {
      setSwapping(false);
    }
  };

  const canSwap = signer && inputAmount && outputAmount && !swapping && !quoting && Number(inputAmount) > 0;

  return (
    <div className="swap-panel">
      <div className="swap-panel-title">Обмен</div>

      {/* Input */}
      <div className="token-input-group">
        <label className="token-input-label">{inputLabel}</label>
        <div className="token-input-row">
          <input
            className="token-input"
            type="number"
            placeholder="0.0"
            value={inputAmount}
            onChange={(e) => {
              setInputAmount(e.target.value);
              setError(null);
              setTxHash(null);
            }}
            disabled={swapping}
            min="0"
            step="any"
          />
          <span className="token-badge">{inputLabel}</span>
        </div>
      </div>

      {/* Flip button */}
      <button className="flip-btn" onClick={handleFlip} disabled={swapping} title="Поменять направление">
        <span className="flip-icon">⇅</span>
      </button>

      {/* Output */}
      <div className="token-input-group output-group">
        <label className="token-input-label">{outputLabel} (получите)</label>
        <div className="token-input-row">
          <input
            className="token-input output-input"
            type="text"
            placeholder={quoting ? "Расчёт..." : "0.0"}
            value={outputAmount}
            readOnly
          />
          <span className="token-badge">{outputLabel}</span>
        </div>
      </div>

      {/* Slippage info */}
      {outputAmount && Number(outputAmount) > 0 && (
        <div className="slippage-info">
          <span className="slippage-label">Допустимый slippage:</span>
          <span className="slippage-value">0.5%</span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="swap-error">
          <span className="error-icon">⚠</span> {error}
        </div>
      )}

      {/* Success */}
      {txHash && (
        <div className="swap-success">
          <span>✓ Своп выполнен!</span>
          <span className="tx-hash" title={txHash}>
            TX: {txHash.slice(0, 10)}...
          </span>
        </div>
      )}

      {/* Swap button */}
      <button
        className={`btn btn-swap ${canSwap ? "active" : ""}`}
        onClick={handleSwap}
        disabled={!canSwap}
      >
        {swapping
          ? "Выполняется..."
          : !signer
          ? "Подключите кошелёк"
          : `Обменять ${inputLabel} → ${outputLabel}`}
      </button>
    </div>
  );
}
