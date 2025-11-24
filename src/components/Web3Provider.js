import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Web3ReactProvider, Web3ReactHooks } from '@web3-react/core';
import { Connector } from '@web3-react/types';
import { ethers } from 'ethers';
import {
  metaMask,
  metaMaskHooks,
  walletConnectV2,
  walletConnectV2Hooks,
  coinbaseWallet,
  coinbaseWalletHooks,
  connectors,
} from '../config/connectors';
import { SEPOLIA_CHAIN_ID } from '../config/chains';

// 创建上下文
const Web3Context = createContext(null);

// 组合所有 connectors 和 hooks
const connectorsWithHooks = [
  [metaMask, metaMaskHooks],
  [walletConnectV2, walletConnectV2Hooks],
  [coinbaseWallet, coinbaseWalletHooks],
];

/**
 * Web3 Context Provider
 * 提供额外的辅助方法和状态
 */
export const Web3ContextProvider = ({ children }) => {
  const [ensName, setEnsName] = useState(null);
  const [balance, setBalance] = useState('0');
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);

  // 直接在顶层调用所有 hooks（符合 React Hooks 规则）
  const metaMaskAccount = metaMaskHooks.useAccount();
  const metaMaskChainId = metaMaskHooks.useChainId();
  const metaMaskIsActive = metaMaskHooks.useIsActive();
  const metaMaskProvider = metaMaskHooks.useProvider();

  const walletConnectAccount = walletConnectV2Hooks.useAccount();
  const walletConnectChainId = walletConnectV2Hooks.useChainId();
  const walletConnectIsActive = walletConnectV2Hooks.useIsActive();
  const walletConnectProvider = walletConnectV2Hooks.useProvider();

  const coinbaseAccount = coinbaseWalletHooks.useAccount();
  const coinbaseChainId = coinbaseWalletHooks.useChainId();
  const coinbaseIsActive = coinbaseWalletHooks.useIsActive();
  const coinbaseProvider = coinbaseWalletHooks.useProvider();

  // 确定当前激活的连接器
  let connector = null;
  let account = null;
  let chainId = null;
  let isActive = false;
  let provider = null;

  if (metaMaskIsActive && metaMaskAccount) {
    connector = metaMask;
    account = metaMaskAccount;
    chainId = metaMaskChainId;
    isActive = metaMaskIsActive;
    provider = metaMaskProvider;
  } else if (walletConnectIsActive && walletConnectAccount) {
    connector = walletConnectV2;
    account = walletConnectAccount;
    chainId = walletConnectChainId;
    isActive = walletConnectIsActive;
    provider = walletConnectProvider;
  } else if (coinbaseIsActive && coinbaseAccount) {
    connector = coinbaseWallet;
    account = coinbaseAccount;
    chainId = coinbaseChainId;
    isActive = coinbaseIsActive;
    provider = coinbaseProvider;
  }

  // 格式化地址
  const formatAddress = useCallback((address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }, []);

  // 格式化余额
  const formatBalance = useCallback((bal) => {
    if (!bal) return '0.0000';
    return parseFloat(bal).toFixed(4);
  }, []);

  // 更新余额
  const updateBalance = async (addr) => {
    if (!addr || !window.ethereum) {
      setBalance('0');
      return;
    }

    try {
      console.log('开始更新余额，地址:', addr);
      
      // 始终使用 window.ethereum 创建新的 provider
      const ethersProvider = new ethers.BrowserProvider(window.ethereum);
      
      const bal = await ethersProvider.getBalance(addr);
      const formattedBal = ethers.formatEther(bal);
      setBalance(formattedBal);
      console.log('✅ 余额更新成功:', formattedBal, 'ETH');
    } catch (error) {
      console.error('❌ 获取余额失败:', error);
      setBalance('0');
    }
  };

  // 解析 ENS
  const resolveENS = async (addr) => {
    if (!addr || !window.ethereum) {
      setEnsName(null);
      return;
    }

    try {
      // 始终使用 window.ethereum 创建新的 provider
      const ethersProvider = new ethers.BrowserProvider(window.ethereum);
      const name = await ethersProvider.lookupAddress(addr);
      setEnsName(name);
    } catch (error) {
      // ENS 解析失败是正常的
      setEnsName(null);
    }
  };

  // 连接钱包
  const connectWallet = useCallback(async (connectorName) => {
    const targetConnector = connectors.find((c) => c.name === connectorName);
    if (!targetConnector) return;

    try {
      await targetConnector.connector.activate(SEPOLIA_CHAIN_ID);
      setIsWalletModalOpen(false);
    } catch (error) {
      console.error('连接失败:', error);
      throw error;
    }
  }, []);

  // 断开连接
  const disconnect = useCallback(async () => {
    if (connector?.deactivate) {
      await connector.deactivate();
    } else if (connector?.resetState) {
      connector.resetState();
    }
    setIsAccountModalOpen(false);
  }, [connector]);

  // 切换网络
  const switchChain = useCallback(
    async (targetChainId) => {
      if (!connector) return;

      try {
        await connector.activate(targetChainId);
      } catch (error) {
        console.error('切换网络失败:', error);
        throw error;
      }
    },
    [connector]
  );

  // 打开/关闭钱包选择模态框
  const openWalletModal = useCallback(() => setIsWalletModalOpen(true), []);
  const closeWalletModal = useCallback(() => setIsWalletModalOpen(false), []);

  // 打开/关闭账户模态框
  const openAccountModal = useCallback(() => setIsAccountModalOpen(true), []);
  const closeAccountModal = useCallback(() => setIsAccountModalOpen(false), []);

  // 获取 signer
  const getSigner = useCallback(async () => {
    if (!account || !window.ethereum) return null;
    try {
      // 始终使用 window.ethereum 创建新的 provider
      const ethersProvider = new ethers.BrowserProvider(window.ethereum);
      return await ethersProvider.getSigner(account);
    } catch (error) {
      console.error('获取 signer 失败:', error);
      return null;
    }
  }, [account]);

  // 监听账户和链变化，更新余额和 ENS
  useEffect(() => {
    if (isActive && account) {
      updateBalance(account);
      resolveENS(account);

      // 每 10 秒更新一次余额
      const interval = setInterval(() => {
        updateBalance(account);
      }, 10000);
      return () => clearInterval(interval);
    } else {
      setBalance('0');
      setEnsName(null);
    }
  }, [isActive, account]);

  // 检查是否在正确的网络
  const isCorrectChain = chainId === SEPOLIA_CHAIN_ID;

  const value = {
    // 连接状态
    connector,
    account,
    chainId,
    isActive,
    provider,
    balance,
    ensName,
    isCorrectChain,

    // Signer
    getSigner,

    // 方法
    connectWallet,
    disconnect,
    switchChain,
    formatAddress,
    formatBalance,
    updateBalance: () => updateBalance(account),

    // 模态框状态
    isWalletModalOpen,
    isAccountModalOpen,
    openWalletModal,
    closeWalletModal,
    openAccountModal,
    closeAccountModal,

    // 可用的连接器列表
    availableConnectors: connectors,
  };

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>;
};

/**
 * useWeb3 Hook
 * 在组件中使用 Web3 功能
 */
export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error('useWeb3 必须在 Web3ContextProvider 内部使用');
  }
  return context;
};

/**
 * 主 Web3Provider 组件
 * 包装 Web3ReactProvider 和 Web3ContextProvider
 */
export const Web3Provider = ({ children }) => {
  return (
    <Web3ReactProvider connectors={connectorsWithHooks}>
      <Web3ContextProvider>{children}</Web3ContextProvider>
    </Web3ReactProvider>
  );
};

export default Web3Provider;

