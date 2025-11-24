// 链配置
export const SEPOLIA_CHAIN_ID = 11155111; // Sepolia 测试网

export const SEPOLIA_CHAIN = {
  chainId: SEPOLIA_CHAIN_ID,
  chainName: 'Sepolia Testnet',
  nativeCurrency: {
    name: 'ETH',
    symbol: 'ETH',
    decimals: 18,
  },
  rpcUrls: [
    'https://rpc.sepolia.org',
    'https://ethereum-sepolia.publicnode.com',
    'https://1rpc.io/sepolia',
  ],
  blockExplorerUrls: ['https://sepolia.etherscan.io'],
};

// 支持的链 ID
export const SUPPORTED_CHAIN_IDS = [SEPOLIA_CHAIN_ID];

// 获取链信息
export const getChainInfo = (chainId) => {
  switch (chainId) {
    case SEPOLIA_CHAIN_ID:
      return SEPOLIA_CHAIN;
    default:
      return null;
  }
};

