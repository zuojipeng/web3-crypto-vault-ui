import { initializeConnector } from '@web3-react/core';
import { MetaMask } from '@web3-react/metamask';
import { WalletConnect as WalletConnectV2 } from '@web3-react/walletconnect-v2';
import { CoinbaseWallet } from '@web3-react/coinbase-wallet';
import { SEPOLIA_CHAIN_ID, SEPOLIA_CHAIN } from './chains';

// MetaMask 连接器
export const [metaMask, metaMaskHooks] = initializeConnector(
  (actions) => new MetaMask({ actions })
);

// WalletConnect V2 连接器
export const [walletConnectV2, walletConnectV2Hooks] = initializeConnector(
  (actions) =>
    new WalletConnectV2({
      actions,
      options: {
        projectId: process.env.REACT_APP_WALLETCONNECT_PROJECT_ID || 'YOUR_PROJECT_ID',
        chains: [SEPOLIA_CHAIN_ID],
        optionalChains: [SEPOLIA_CHAIN_ID],
        showQrModal: true,
        rpcMap: {
          [SEPOLIA_CHAIN_ID]: SEPOLIA_CHAIN.rpcUrls[0],
        },
        metadata: {
          name: 'Web3 Crypto DApp',
          description: '加密转账 & 链上红包 DApp',
          url: window.location.origin,
          icons: ['https://avatars.githubusercontent.com/u/37784886'],
        },
      },
    })
);

// Coinbase Wallet 连接器
export const [coinbaseWallet, coinbaseWalletHooks] = initializeConnector(
  (actions) =>
    new CoinbaseWallet({
      actions,
      options: {
        url: SEPOLIA_CHAIN.rpcUrls[0],
        appName: 'Web3 Crypto DApp',
        appLogoUrl: 'https://avatars.githubusercontent.com/u/37784886',
        reloadOnDisconnect: false,
      },
    })
);

// 所有连接器列表
export const connectors = [
  {
    connector: metaMask,
    hooks: metaMaskHooks,
    name: 'MetaMask',
    icon: '🦊',
    description: '连接到 MetaMask 钱包',
  },
  {
    connector: walletConnectV2,
    hooks: walletConnectV2Hooks,
    name: 'WalletConnect',
    icon: '🔗',
    description: '使用 WalletConnect 扫码连接',
  },
  {
    connector: coinbaseWallet,
    hooks: coinbaseWalletHooks,
    name: 'Coinbase Wallet',
    icon: '🔵',
    description: '连接到 Coinbase 钱包',
  },
];

// 获取当前激活的连接器
export const getActiveConnector = () => {
  for (const { connector, hooks } of connectors) {
    if (hooks.useIsActive()) {
      return connector;
    }
  }
  return null;
};

