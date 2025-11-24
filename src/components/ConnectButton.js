import React from 'react';
import { useWeb3 } from './Web3Provider';
import { SEPOLIA_CHAIN_ID } from '../config/chains';
import './ConnectButton.css';

/**
 * 连接按钮组件
 * 显示在顶部导航栏，支持连接/断开钱包、显示账户信息
 */
const ConnectButton = () => {
  const {
    account,
    chainId,
    isActive,
    balance,
    ensName,
    isCorrectChain,
    formatAddress,
    formatBalance,
    openWalletModal,
    openAccountModal,
    switchChain,
  } = useWeb3();

  // 未连接状态
  if (!isActive || !account) {
    return (
      <button className="connect-btn" onClick={openWalletModal}>
        <span className="connect-btn-icon">🔗</span>
        <span className="connect-btn-text">连接钱包</span>
      </button>
    );
  }

  // 错误的网络
  if (!isCorrectChain) {
    return (
      <button
        className="connect-btn connect-btn-error"
        onClick={() => switchChain(SEPOLIA_CHAIN_ID)}
      >
        <span className="connect-btn-icon">⚠️</span>
        <span className="connect-btn-text">切换到 Sepolia</span>
      </button>
    );
  }

  // 已连接状态
  return (
    <div className="account-container">
      {/* 余额显示 */}
      <div className="account-balance">
        <span className="balance-icon">💰</span>
        <span className="balance-text">{formatBalance(balance)} ETH</span>
      </div>

      {/* 账户地址 */}
      <button className="account-button" onClick={openAccountModal}>
        <div className="account-avatar">
          {ensName ? ensName.charAt(0).toUpperCase() : account.charAt(2).toUpperCase()}
        </div>
        <span className="account-address">
          {ensName || formatAddress(account)}
        </span>
      </button>
    </div>
  );
};

export default ConnectButton;

