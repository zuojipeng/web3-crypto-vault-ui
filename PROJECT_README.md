# Web3 加密转账 & 链上红包 DApp

一个基于 React + Ethers.js 的去中心化应用，包含加密转账和链上红包两大功能模块。

## 🚀 功能特性

### 1. 加密转账模块 (ZeroTransfer)
- 🔐 数据加密传输：支持明文加密后上链
- 📊 数据查询：通过 The Graph 进行链上数据索引
- 🔍 多种查询方式：支持子图查询和直接链上查询
- 💾 历史记录：查看所有转账历史记录
- 🔗 交易详情：支持通过交易哈希查询详细信息

### 2. 链上红包模块 (RedPacket)
- 🧧 创建红包：自定义金额、数量和祝福语
- 🎯 抢红包：公平随机算法分配金额
- 📱 实时通知：事件监听，及时反馈
- 🔗 ENS 支持：显示用户 ENS 名称
- 💰 余额管理：实时显示钱包余额
- 📊 统计信息：红包状态、剩余金额等

### 3. 钱包连接
- 🔌 MetaMask 集成
- 🌐 网络自动切换 (Sepolia Testnet)
- 👛 钱包信息显示
- 🏷️ ENS 名称解析

## 🛠️ 技术栈

- **前端框架**: React 18
- **路由**: React Router
- **区块链交互**: Ethers.js v6
- **智能合约**: Solidity ^0.8.19
- **样式**: CSS3 + 自定义组件
- **状态管理**: React Context + Hooks

## 📦 安装和运行

### 1. 克隆项目
```bash
git clone <repository-url>
cd web3-ebcryot-app-zuo
```

### 2. 安装依赖
```bash
npm install react-router-dom @web3-react/core @web3-react/injected-connector @web3-react/walletconnect-connector
```

### 3. 环境配置
复制 `.env` 并配置：

```env
# ZeroTransfer 合约配置
REACT_APP_CONTRACT_ADDRESS=0xdc8f04D0BaAFC201C84A8ab3d4488BD35C820f22
REACT_APP_GRAPH_API_ENDPOINT=https://api.studio.thegraph.com/query/1715950/sepolia-subgraph/0.0.1

# 网络配置
REACT_APP_SEPOLIA_CHAIN_ID=0xaa36a7
REACT_APP_INFURA_API_KEY=your_infura_api_key

# 红包合约配置
REACT_APP_RED_PACKET_CONTRACT_ADDRESS=your_red_packet_contract_address
```

### 4. 启动应用
```bash
npm start
```

应用将在 http://localhost:3000 启动

## 📋 智能合约部署

### RedPacket 合约部署
1. 编译合约（使用 Hardhat）：
```bash
npx hardhat compile
```

2. 部署到 Sepolia：
```bash
npx hardhat run scripts/deploy.js --network sepolia
```

3. 更新环境变量中的合约地址

## 📱 使用指南

### 加密转账功能
1. 连接 MetaMask 钱包
2. 输入要加密的明文数据
3. 点击"发起转账"（仅需支付 Gas 费）
4. 复制交易哈希，可查询解密后的数据

### 红包功能
1. **发红包**：
   - 输入红包总金额 (ETH)
   - 设置红包个数
   - 添加祝福语
   - 点击"发红包"

2. **抢红包**：
   - 输入红包ID
   - 点击"抢红包"
   - 系统自动分配金额

3. **查看红包**：
   - 查看我的红包列表
   - 查看红包详情和状态

## 🎯 特色功能

### 数据加密
- 使用 Base64 + 十六进制编码
- 客户端加密，数据安全
- 支持中文和特殊字符

### 红包算法
- 基于区块哈希的伪随机数
- 公平分配，防作弊
- 自动处理最后一个红包

### 事件监听
- 实时监听合约事件
- 友好的通知提示
- 自动更新界面状态

## 🔒 安全考虑

- 智能合约使用 OpenZeppelin 库
- 防重入攻击保护
- 使用 SafeMath 进行安全计算
- 前端输入验证和清理

## 🐛 问题排查

### 常见问题

1. **环境变量未生效**
   - 重启开发服务器
   - 检查 .env 文件命名

2. **合约调用失败**
   - 检查合约地址是否正确
   - 确认网络配置 (Sepolia)
   - 检查钱包余额

3. **The Graph 查询失败**
   - 确认子图部署状态
   - 检查 API 端点是否正确
   - 等待数据索引完成

## 📄 许可证

MIT License

---

**⚠️ 注意**: 这是一个学习项目，请勿在生产环境中使用真实资金。