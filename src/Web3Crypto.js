import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './Web3Crypto.css';

const Web3Crypto = () => {
  // 配置项 - 从环境变量读取
  const CONTRACT_ADDRESS = process.env.REACT_APP_CONTRACT_ADDRESS;
  const GRAPH_API_ENDPOINT = process.env.REACT_APP_GRAPH_API_ENDPOINT;
  const SEPOLIA_CHAIN_ID = process.env.REACT_APP_SEPOLIA_CHAIN_ID;

  // 合约ABI
  const CONTRACT_ABI = [
    "function transferToZero(bytes calldata encryptedData) external payable",
    "event TransferWithData(address indexed from, address indexed to, bytes encryptedData, uint256 timestamp)"
  ];

  // 状态管理
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [accountInfo, setAccountInfo] = useState({
    address: '',
    balance: '',
    isConnected: false
  });
  const [walletStatus, setWalletStatus] = useState({ type: 'info', message: '未连接钱包' });
  const [plaintext, setPlaintext] = useState('');
  const [txStatus, setTxStatus] = useState({ type: '', message: '' });
  const [txResult, setTxResult] = useState({ hash: '', show: false });
  const [graphTxHash, setGraphTxHash] = useState('');
  const [decryptedResult, setDecryptedResult] = useState({ type: '', message: '' });
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState({
    connect: false,
    send: false,
    query: false,
    history: false
  });

  // 工具函数
  const formatAddress = (address) => {
    if (!address) return "";
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const encryptToHex = (plaintext) => {
    if (!plaintext) return "";
    const base64 = btoa(encodeURIComponent(plaintext));
    let hex = '';
    for (let i = 0; i < base64.length; i++) {
      hex += base64.charCodeAt(i).toString(16).padStart(2, '0');
    }
    return hex;
  };

  const decryptFromHex = (hexStr) => {
    if (!hexStr) return "";
    let base64 = '';
    for (let i = 0; i < hexStr.length; i += 2) {
      base64 += String.fromCharCode(parseInt(hexStr.substr(i, 2), 16));
    }
    return decodeURIComponent(atob(base64));
  };

  // 连接钱包
  const connectWallet = async () => {
    if (!window.ethereum) {
      setWalletStatus({ type: 'error', message: '请先安装MetaMask插件！' });
      return;
    }

    try {
      setLoading(prev => ({ ...prev, connect: true }));
      setWalletStatus({ type: 'info', message: '正在连接钱包...' });

      // 请求连接钱包
      await window.ethereum.request({ method: 'eth_requestAccounts' });

      // 检查网络
      const chainId = await window.ethereum.request({ method: 'eth_chainId' });
      if (chainId !== SEPOLIA_CHAIN_ID) {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: SEPOLIA_CHAIN_ID }]
        });
      }

      // 初始化Provider和Signer
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      // 获取账户信息
      const address = await signer.getAddress();
      const balanceWei = await provider.getBalance(address);
      const balance = ethers.formatEther(balanceWei);

      setProvider(provider);
      setSigner(signer);
      setContract(contract);
      setAccountInfo({
        address: formatAddress(address),
        balance: parseFloat(balance).toFixed(6),
        isConnected: true
      });
      setWalletStatus({ type: 'success', message: '钱包连接成功！' });

    } catch (err) {
      setWalletStatus({ type: 'error', message: `连接失败：${err.message.slice(0, 50)}` });
    } finally {
      setLoading(prev => ({ ...prev, connect: false }));
    }
  };

  // 发起转账
  const sendTransaction = async () => {
    if (!plaintext.trim()) {
      setTxStatus({ type: 'error', message: '请输入要加密的明文！' });
      return;
    }

    try {
      setLoading(prev => ({ ...prev, send: true }));
      setTxStatus({ type: 'info', message: '等待MetaMask确认交易...' });

      // 加密明文
      const encryptedData = encryptToHex(plaintext);
      const tx = await contract.transferToZero(`0x${encryptedData}`, {
        value: ethers.parseEther('0')
      });

      setTxStatus({ type: 'info', message: `交易已提交，哈希：${tx.hash.slice(0, 10)}...` });

      // 等待交易确认
      await tx.wait();

      setTxStatus({ type: 'success', message: '交易成功！已触发TransferWithData事件' });
      setTxResult({
        hash: tx.hash,
        show: true
      });

    } catch (err) {
      setTxStatus({ type: 'error', message: `交易失败：${err.message.slice(0, 50)}` });
    } finally {
      setLoading(prev => ({ ...prev, send: false }));
    }
  };

  // 查询单交易
const queryTransaction = async () => {
  if (!graphTxHash.trim() || !graphTxHash.startsWith('0x') || graphTxHash.length !== 66) {
    setDecryptedResult({ type: 'error', message: '请输入有效的交易哈希（以0x开头，66位）！' });
    return;
  }

  try {
    setLoading(prev => ({ ...prev, query: true }));
    setDecryptedResult({ type: 'info', message: '正在从The Graph获取数据...' });

    // GraphQL查询
    const query = `
      query GetTransferData($txHash: Bytes!) {
        transferWithDatas(where: {txHash: $txHash}) {
          encryptedData
          from
          timestamp
          txHash
        }
      }
    `;

    const response = await fetch(GRAPH_API_ENDPOINT, {
      method: 'POST',
      headers: {
        'accept': 'application/graphql-response+json, application/json, multipart/mixed',
        'content-type': 'application/json',
        'origin': 'https://api.studio.thegraph.com',
        'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36'
      },
      body: JSON.stringify({
        query: query,
        operationName: "GetTransferData",
        variables: { txHash: graphTxHash },
        extensions: {}
      })
    });

    const data = await response.json();

    // 详细错误日志
    if (data.errors) {
      console.error('GraphQL错误：', data.errors);
      throw new Error('子图查询接口返回错误，请检查子图部署状态');
    }
    if (!data.data.transferWithDatas.length) {
      console.log('查询结果为空，可能原因：交易哈希错误或子图未索引');
      throw new Error('未找到该交易数据，请确认交易哈希正确且已被索引（通常需等待1-5分钟）');
    }

    // 验证返回的txHash是否与输入一致
    const returnedTxHash = data.data.transferWithDatas[0].txHash;
    if (returnedTxHash.toLowerCase() !== graphTxHash.toLowerCase()) {
      throw new Error('子图返回的交易哈希与输入不一致，可能是子图配置错误');
    }

    const encryptedData = data.data.transferWithDatas[0].encryptedData.slice(2);
    const decryptedText = decryptFromHex(encryptedData);
    const from = formatAddress(data.data.transferWithDatas[0].from);
    const time = new Date(data.data.transferWithDatas[0].timestamp * 1000).toLocaleString();

    setDecryptedResult({
      type: 'success',
      message: `解密成功：${decryptedText}\n发起地址：${from}\n交易时间：${time}`
    });

  } catch (err) {
    setDecryptedResult({ type: 'error', message: `查询失败：${err.message}` });
    console.error('查询交易失败：', err);
  } finally {
    setLoading(prev => ({ ...prev, query: false }));
  }
};

  // 查询交易历史
  const fetchHistory = async () => {
    try {
      setLoading(prev => ({ ...prev, history: true }));

      // GraphQL查询
      const query = `
        query GetAllTransfers {
          transferWithDatas(first: 10, orderBy: timestamp, orderDirection: desc) {
            id
            from
            to
            encryptedData
            timestamp
            txHash
          }
        }
      `;

      const response = await fetch(GRAPH_API_ENDPOINT, {
        method: 'POST',
        headers: {
          'accept': 'application/graphql-response+json, application/json, multipart/mixed',
          'content-type': 'application/json',
          'origin': 'https://api.studio.thegraph.com',
          'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36'
        },
        body: JSON.stringify({
          query: query,
          operationName: "GetAllTransfers",
          extensions: {}
        })
      });

      const data = await response.json();

      if (data.errors || !data.data.transferWithDatas.length) {
        setHistory([]);
        return;
      }

      // 处理历史数据
      const processedHistory = data.data.transferWithDatas.map(transfer => ({
        ...transfer,
        decrypted: decryptFromHex(transfer.encryptedData.slice(2)),
        time: new Date(transfer.timestamp * 1000).toLocaleString()
      }));

      setHistory(processedHistory);

    } catch (err) {
      console.error('加载历史失败：', err.message);
    } finally {
      setLoading(prev => ({ ...prev, history: false }));
    }
  };

  return (
    <div className="container">
      <header>
        <h1>Sepolia ZeroTransfer</h1>
        <p>智能合约转账 + The Graph数据索引工具</p>
      </header>

      {/* 钱包连接 */}
      <div className="card">
        <h3>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          账户信息
        </h3>
        <button onClick={connectWallet} disabled={loading.connect}>
          {loading.connect ? '连接中...' : '连接MetaMask钱包'}
        </button>
        <div className={`status ${walletStatus.type}`}>
          {walletStatus.message}
        </div>
        {accountInfo.isConnected && (
          <div className="account-info">
            <p><strong>当前地址：</strong> <span className="address-chip">{accountInfo.address}</span></p>
            <p><strong>Sepolia余额：</strong> {accountInfo.balance} ETH</p>
          </div>
        )}
      </div>

      {/* 发起转账 */}
      <div className="card">
        <h3>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          发起合约转账（至Zero Address）
        </h3>
        <div className="form-group">
          <label htmlFor="plaintext">输入明文（将自动加密存储）</label>
          <textarea
            id="plaintext"
            rows="3"
            placeholder="例如：Hello Web3! 这是加密数据"
            value={plaintext}
            onChange={(e) => setPlaintext(e.target.value)}
          />
        </div>
        <button
          onClick={sendTransaction}
          disabled={!accountInfo.isConnected || loading.send || !plaintext.trim()}
        >
          {loading.send ? (
            <>
              处理中...
              <span className="loading"></span>
            </>
          ) : '发起转账（仅付Gas费）'}
        </button>
        <div className={`status ${txStatus.type}`}>
          {txStatus.message.split('\n').map((line, index) => (
            <span key={index}>{line}<br /></span>
          ))}
        </div>
        {txResult.show && (
          <div className="tx-result">
            <p><strong>交易哈希：</strong>
              <a
                href={`https://sepolia.etherscan.io/tx/${txResult.hash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="tx-link"
              >
                {txResult.hash}
              </a>
            </p>
          </div>
        )}
      </div>

      {/* 单交易查询 */}
      <div className="card">
        <h3>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          交易哈希查询（解密数据）
        </h3>
        <div className="form-group">
          <label htmlFor="graphTxHash">输入交易哈希</label>
          <input
            type="text"
            id="graphTxHash"
            placeholder="粘贴转账成功后的交易哈希（以0x开头）"
            value={graphTxHash}
            onChange={(e) => setGraphTxHash(e.target.value)}
          />
        </div>
        <button onClick={queryTransaction} disabled={loading.query}>
          {loading.query ? (
            <>
              查询中...
              <span className="loading"></span>
            </>
          ) : '查询数据并解密'}
        </button>
        <div className={`status ${decryptedResult.type}`}>
          {decryptedResult.message.split('\n').map((line, index) => (
            <span key={index}>{line}<br /></span>
          ))}
        </div>
      </div>

      {/* 交易历史 */}
      <div className="card">
        <h3>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          交易历史记录
        </h3>
        <button onClick={fetchHistory} disabled={loading.history}>
          {loading.history ? (
            <>
              加载中...
              <span className="loading"></span>
            </>
          ) : '查询所有交易'}
        </button>
        <div className="history-container">
          {history.length === 0 && !loading.history ? (
            <div className="empty-state">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="currentColor" viewBox="0 0 16 16">
                <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/>
                <path d="M6.5 7.5a.5.5 0 0 0 0 1h3a.5.5 0 0 0 0-1h-3zm-2-2a.5.5 0 0 0 0 1h7a.5.5 0 0 0 0-1h-7zm-2-2a.5.5 0 0 0 0 1h7a.5.5 0 0 0 0-1h-7z"/>
              </svg>
              <p>暂无交易记录，请先发起转账</p>
            </div>
          ) : (
            history.length > 0 && (
              <table className="history-table">
                <thead>
                  <tr>
                    <th>发起地址</th>
                    <th>接收地址</th>
                    <th>明文数据</th>
                    <th>交易时间</th>
                    <th>交易哈希</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((transfer, index) => (
                    <tr key={index}>
                      <td>{formatAddress(transfer.from)}</td>
                      <td>{formatAddress(transfer.to)}</td>
                      <td>{transfer.decrypted}</td>
                      <td>{transfer.time}</td>
                      <td>
                        <a
                          href={`https://sepolia.etherscan.io/tx/${transfer.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tx-link"
                        >
                          {transfer.txHash.slice(0, 10)}...
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default Web3Crypto;