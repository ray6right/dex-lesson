import { useWallet } from "./hooks/useWallet.js";
import { usePool } from "./hooks/usePool.js";
import { Header } from "./components/Header.jsx";
import { PoolInfo } from "./components/PoolInfo.jsx";
import { SwapPanel } from "./components/SwapPanel.jsx";
import { AMMVisualizer } from "./components/AMMVisualizer.jsx";
import "./App.css";

export default function App() {
  const wallet = useWallet();
  const { poolState, loading, refresh } = usePool(wallet.provider, wallet.address);

  return (
    <div className="app">
      <Header
        address={wallet.address}
        shortAddress={wallet.shortAddress}
        onConnect={wallet.connect}
        connecting={wallet.connecting}
        error={wallet.error}
      />

      <main className="main">
        <div className="hero">
          <h1 className="hero-title">
            Децентрализованный обменник
          </h1>
          <p className="hero-subtitle">
            Обмен ETH ↔ DMT на базе формулы <strong>x · y = k</strong>
          </p>
        </div>

        <div className="content-grid">
          <div className="left-col">
            <PoolInfo poolState={poolState} loading={loading} />
            {poolState && (
              <AMMVisualizer
                ethReserve={poolState.ethReserve}
                tokenReserve={poolState.tokenReserve}
              />
            )}
          </div>

          <div className="right-col">
            <SwapPanel
              provider={wallet.provider}
              signer={wallet.signer}
              symbol={poolState?.symbol || "DMT"}
              onSwapSuccess={refresh}
            />

            {!wallet.isConnected && (
              <div className="connect-hint">
                <div className="connect-hint-icon">🦊</div>
                <div className="connect-hint-text">
                  Подключите MetaMask для выполнения свопов
                </div>
                <button
                  className="btn btn-primary"
                  onClick={wallet.connect}
                  disabled={wallet.connecting}
                >
                  Подключить кошелёк
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="how-it-works">
          <h2>Как работает AMM</h2>
          <div className="steps-grid">
            <div className="step">
              <div className="step-num">1</div>
              <div className="step-title">Пул ликвидности</div>
              <div className="step-text">
                Контракт хранит резервы ETH и токенов. Их произведение{" "}
                <code>x · y = k</code> остаётся константой при любом свопе.
              </div>
            </div>
            <div className="step">
              <div className="step-num">2</div>
              <div className="step-title">Цена из резервов</div>
              <div className="step-text">
                Цена определяется соотношением резервов. Чем больше ETH
                покупают — тем выше цена ETH (это и есть slippage).
              </div>
            </div>
            <div className="step">
              <div className="step-num">3</div>
              <div className="step-title">approve → swap</div>
              <div className="step-text">
                Для обмена токенов нужен <code>approve</code> — разрешение
                DEX тратить ваши токены. Затем вызывается{" "}
                <code>swapTokenForETH</code>.
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="footer">
        <span>SimpleDEX · OTUS «Разработка децентрализованных приложений»</span>
      </footer>
    </div>
  );
}
