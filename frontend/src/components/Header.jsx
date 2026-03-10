// components/Header.jsx — шапка с кнопкой подключения кошелька
export function Header({ address, shortAddress, onConnect, connecting, error }) {
  return (
    <header className="dex-header">
      <div className="header-left">
        <div className="logo">
          <span className="logo-icon">⬡</span>
          <span className="logo-text">SimpleDEX</span>
        </div>
        <span className="logo-badge">Hardhat Local</span>
      </div>

      <div className="header-right">
        {error && <span className="header-error">{error}</span>}
        {address ? (
          <div className="wallet-chip connected">
            <span className="wallet-dot" />
            <span className="wallet-address">{shortAddress}</span>
          </div>
        ) : (
          <button
            className="btn btn-primary"
            onClick={onConnect}
            disabled={connecting}
          >
            {connecting ? "Подключение..." : "Подключить кошелёк"}
          </button>
        )}
      </div>
    </header>
  );
}
