import React, { useState } from 'react';
import { useWeb3 } from './Web3Provider';
import './AccountModal.css';

/**
 * 账户详情模态框
 * 显示账户信息、余额、断开连接等操作
 */
const AccountModal = () => {
  const {
    account,
    chainId,
    balance,
    ensName,
    isAccountModalOpen,
    closeAccountModal,
    disconnect,
    formatAddress,
    formatBalance,
  } = useWeb3();

  const [copied, setCopied] = useState(false);

  if (!isAccountModalOpen || !account) return null;

  // 复制地址到剪贴板
  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(account);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('复制失败:', err);
    }
  };

  // 断开连接
  const handleDisconnect = async () => {
    await disconnect();
    closeAccountModal();
  };

  // 在区块浏览器中查看
  const viewOnExplorer = () => {
    window.open(`https://sepolia.etherscan.io/address/${account}`, '_blank');
  };

  return (
    <div className="account-modal-overlay" onClick={closeAccountModal}>
      <div className="account-modal" onClick={(e) => e.stopPropagation()}>
        <div className="account-modal-header">
          <h2>账户信息</h2>
          <button className="account-modal-close" onClick={closeAccountModal}>
            ✕
          </button>
        </div>

        <div className="account-modal-content">
          {/* 账户头像和名称 */}
          <div className="account-profile">
            <div className="account-profile-avatar">
              {ensName ? ensName.charAt(0).toUpperCase() : account.charAt(2).toUpperCase()}
            </div>
            <div className="account-profile-info">
              {ensName && <div className="account-ens-name">{ensName}</div>}
              <div className="account-profile-address">{formatAddress(account)}</div>
            </div>
          </div>

          {/* 余额卡片 */}
          <div className="account-balance-card">
            <div className="balance-card-label">余额</div>
            <div className="balance-card-amount">
              <span className="balance-card-value">{formatBalance(balance)}</span>
              <span className="balance-card-symbol">ETH</span>
            </div>
            <div className="balance-card-network">Sepolia 测试网</div>
          </div>

          {/* 操作按钮组 */}
          <div className="account-actions">
            <button className="account-action-btn" onClick={copyAddress}>
              <span className="action-btn-icon">{copied ? '✓' : '📋'}</span>
              <span className="action-btn-text">{copied ? '已复制' : '复制地址'}</span>
            </button>

            <button className="account-action-btn" onClick={viewOnExplorer}>
              <span className="action-btn-icon">🔍</span>
              <span className="action-btn-text">查看浏览器</span>
            </button>
          </div>

          {/* 完整地址显示 */}
          <div className="account-full-address">
            <div className="full-address-label">完整地址</div>
            <div className="full-address-value">{account}</div>
          </div>

          {/* 断开连接按钮 */}
          <button className="disconnect-button" onClick={handleDisconnect}>
            <span className="disconnect-icon">🔌</span>
            <span>断开连接</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AccountModal;

