import React, { useState } from 'react';
import { useWeb3 } from './Web3Provider';
import './WalletModal.css';

/**
 * 钱包选择模态框
 * 显示可用的钱包连接选项
 */
const WalletModal = () => {
  const {
    isWalletModalOpen,
    closeWalletModal,
    connectWallet,
    availableConnectors,
  } = useWeb3();

  const [connecting, setConnecting] = useState(null);
  const [error, setError] = useState(null);

  if (!isWalletModalOpen) return null;

  const handleConnect = async (connectorName) => {
    setConnecting(connectorName);
    setError(null);

    try {
      await connectWallet(connectorName);
    } catch (err) {
      console.error('连接失败:', err);
      setError(err.message || '连接失败，请重试');
    } finally {
      setConnecting(null);
    }
  };

  return (
    <div className="wallet-modal-overlay" onClick={closeWalletModal}>
      <div className="wallet-modal" onClick={(e) => e.stopPropagation()}>
        <div className="wallet-modal-header">
          <h2>连接钱包</h2>
          <button className="wallet-modal-close" onClick={closeWalletModal}>
            ✕
          </button>
        </div>

        <div className="wallet-modal-content">
          <p className="wallet-modal-description">
            选择一个钱包以连接到 Web3 DApp
          </p>

          {error && (
            <div className="wallet-modal-error">
              ⚠️ {error}
            </div>
          )}

          <div className="wallet-list">
            {availableConnectors.map((wallet) => (
              <button
                key={wallet.name}
                className="wallet-option"
                onClick={() => handleConnect(wallet.name)}
                disabled={connecting !== null}
              >
                <div className="wallet-icon">{wallet.icon}</div>
                <div className="wallet-info">
                  <div className="wallet-name">{wallet.name}</div>
                  <div className="wallet-description">{wallet.description}</div>
                </div>
                {connecting === wallet.name && (
                  <div className="wallet-connecting">连接中...</div>
                )}
              </button>
            ))}
          </div>

          <div className="wallet-modal-footer">
            <p className="wallet-modal-tip">
              💡 首次使用？请确保已安装对应的钱包扩展
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WalletModal;

