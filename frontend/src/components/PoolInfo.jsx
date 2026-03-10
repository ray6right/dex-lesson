// components/PoolInfo.jsx — информационная панель о состоянии пула
export function PoolInfo({ poolState, loading }) {
  if (loading && !poolState) {
    return (
      <div className="pool-info skeleton">
        <div className="pool-info-title">Состояние пула</div>
        <div className="pool-stats">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="stat-card loading" />
          ))}
        </div>
      </div>
    );
  }

  if (!poolState) {
    return (
      <div className="pool-info empty">
        <span>Подключите кошелёк для отображения данных пула</span>
      </div>
    );
  }

  const { ethReserve, tokenReserve, price, ethBalance, tokenBalance, symbol } =
    poolState;

  const formatNum = (n, decimals = 4) =>
    Number(n).toLocaleString("ru-RU", {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals,
    });

  return (
    <div className="pool-info">
      <div className="pool-info-header">
        <span className="pool-info-title">Состояние пула</span>
        {loading && <span className="refreshing-dot" title="Обновление..." />}
      </div>

      <div className="pool-stats">
        <div className="stat-card">
          <div className="stat-label">ETH в пуле</div>
          <div className="stat-value eth-color">{formatNum(ethReserve, 4)} ETH</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{symbol} в пуле</div>
          <div className="stat-value token-color">
            {formatNum(tokenReserve, 2)} {symbol}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Цена</div>
          <div className="stat-value price-color">
            1 ETH = {formatNum(price, 2)} {symbol}
          </div>
        </div>
        <div className="stat-card highlight">
          <div className="stat-label">Ваш баланс ETH</div>
          <div className="stat-value">{formatNum(ethBalance, 4)} ETH</div>
          <div className="stat-sublabel">
            {formatNum(tokenBalance, 2)} {symbol}
          </div>
        </div>
      </div>

      <div className="formula-hint">
        <span className="formula-label">AMM формула:</span>
        <span className="formula-text">x · y = k</span>
        <span className="formula-k">
          k ≈ {formatNum(Number(ethReserve) * Number(tokenReserve), 0)}
        </span>
      </div>
    </div>
  );
}
