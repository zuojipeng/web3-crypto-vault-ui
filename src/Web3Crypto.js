import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from './components/Web3Provider';
import './Web3Crypto.css';

// 从环境变量读取配置，并提供备用值
const CONTRACT_ADDRESS = process.env.REACT_APP_CONTRACT_ADDRESS || '0xYourContractAddress';
const GRAPH_API_ENDPOINT = process.env.REACT_APP_GRAPH_API_ENDPOINT || '';
const INFURA_API_KEY = process.env.REACT_APP_INFURA_API_KEY || '';

// 合约 ABI
const CONTRACT_ABI = [
  "function transferToZero(bytes calldata encryptedData) external payable",
  "event TransferWithData(address indexed from, address indexed to, bytes encryptedData, uint256 timestamp)"
];

// 初始化一个不依赖钱包的、用于链上查询的 Provider
const chainProvider = new ethers.JsonRpcProvider(`https://sepolia.infura.io/v3/${INFURA_API_KEY}`);

const Web3Crypto = () => {
  // --- 1. 使用 web3-react 钱包钩子 ---
  const {
    account,
    isActive,
    balance,
    formatAddress,
    openWalletModal,
    getSigner,
  } = useWeb3();

  const [signer, setSigner] = useState(null);

  // --- 2. 管理组件内部状态 ---
  const [contract, setContract] = useState(null);
  const [plaintext, setPlaintext] = useState('');
  const [txStatus, setTxStatus] = useState({ type: '', message: '' });
  const [txResult, setTxResult] = useState({ hash: '', show: false });
  const [graphTxHash, setGraphTxHash] = useState('');
  const [decryptedResult, setDecryptedResult] = useState({ type: '', message: '' });
  const [history, setHistory] = useState([]);
  const [historySource, setHistorySource] = useState('subgraph'); // 'subgraph' or 'chain'
  const [loading, setLoading] = useState({
    send: false,
    query: false,
    history: false,
  });

  // --- 3. 副作用处理 ---

  // 当账户可用时，获取 signer 并创建合约实例
  useEffect(() => {
    const loadSigner = async () => {
      if (isActive && account) {
        const ethSigner = await getSigner();
        setSigner(ethSigner);
        if (ethSigner) {
          const contractInstance = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, ethSigner);
          setContract(contractInstance);
        }
      } else {
        setSigner(null);
        setContract(null);
      }
    };
    loadSigner();
  }, [isActive, account, getSigner]);

  // --- 4. 核心功能函数 ---

  const encryptToHex = (text) => {
    if (!text) return "";
    const base64 = btoa(encodeURIComponent(text));
    let hex = '';
    for (let i = 0; i < base64.length; i++) {
      hex += base64.charCodeAt(i).toString(16).padStart(2, '0');
    }
    return '0x' + hex;
  };

  const decryptFromHex = (hexStr) => {
    if (!hexStr || !hexStr.startsWith('0x')) return "无效数据";
    const hex = hexStr.slice(2);
    let base64 = '';
    for (let i = 0; i < hex.length; i += 2) {
      base64 += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
    }
    try {
      return decodeURIComponent(atob(base64));
    } catch (e) {
      return "解密失败";
    }
  };

  // 发起转账
  const sendTransaction = async () => {
    if (!plaintext.trim() || !contract) return;
    setTxStatus({ type: '', message: '' });
    setTxResult({ hash: '', show: false });
    try {
      setLoading(prev => ({ ...prev, send: true }));
      setTxStatus({ type: 'info', message: '等待钱包确认...' });
      const encryptedData = encryptToHex(plaintext);
      const tx = await contract.transferToZero(encryptedData);
      setTxStatus({ type: 'info', message: `交易已提交，等待确认...` });
      await tx.wait();
      setTxStatus({ type: 'success', message: '交易成功！' });
      setTxResult({ hash: tx.hash, show: true });
    } catch (err) {
      setTxStatus({ type: 'error', message: `交易失败: ${err.reason || err.message}` });
    } finally {
      setLoading(prev => ({ ...prev, send: false }));
    }
  };

  // 从子图查询单笔交易
  const queryTransactionFromGraph = async () => {
    if (!graphTxHash.trim() || !graphTxHash.startsWith('0x')) {
        setDecryptedResult({ type: 'error', message: '请输入有效的交易哈希' });
        return;
    }
    setDecryptedResult({ type: '', message: '' });
    try {
        setLoading(prev => ({ ...prev, query: true }));
        setDecryptedResult({ type: 'info', message: '正在从 The Graph 查询...' });
        const query = `
          query GetTransferData($txHash: Bytes!) {
            transferWithDatas(where: {txHash: $txHash}) {
              encryptedData from timestamp
            }
          }`;
        const response = await fetch(GRAPH_API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query, variables: { txHash: graphTxHash } }),
        });
        const result = await response.json();
        if (result.errors || !result.data.transferWithDatas.length) {
            throw new Error('未在子图中找到该交易，请确认哈希正确或等待子图索引。');
        }
        const data = result.data.transferWithDatas[0];
        const decryptedText = decryptFromHex(data.encryptedData);
        const time = new Date(data.timestamp * 1000).toLocaleString();
        setDecryptedResult({
            type: 'success',
            message: `解密成功: ${decryptedText}\n发起地址: ${formatAddress(data.from)}\n交易时间: ${time}`
        });
    } catch (err) {
        setDecryptedResult({ type: 'error', message: `查询失败: ${err.message}` });
    } finally {
        setLoading(prev => ({ ...prev, query: false }));
    }
  };

  // 从子图查询历史
  const fetchHistoryFromSubgraph = async () => {
    try {
      const query = `
        query GetAllTransfers {
          transferWithDatas(first: 10, orderBy: timestamp, orderDirection: desc) {
            from to encryptedData timestamp txHash
          }
        }`;
      const response = await fetch(GRAPH_API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      const result = await response.json();
      if (result.errors || !result.data.transferWithDatas) {
        throw new Error('从子图获取数据失败');
      }
      const processedHistory = result.data.transferWithDatas.map(t => ({
        ...t,
        decrypted: decryptFromHex(t.encryptedData),
        time: new Date(t.timestamp * 1000).toLocaleString(),
      }));
      setHistory(processedHistory);
    } catch (err) {
      console.error(err);
      setHistory([]);
    }
  };
  
  // 从链上查询历史
  const fetchHistoryFromChain = async () => {
    try {
      const chainContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, chainProvider);
      const filter = chainContract.filters.TransferWithData();
      const events = await chainContract.queryFilter(filter, 'earliest', 'latest');
      const processedHistory = await Promise.all(
        events.reverse().slice(0, 10).map(async (e) => {
          const block = await e.getBlock();
          return {
            from: e.args.from,
            to: e.args.to,
            decrypted: decryptFromHex(e.args.encryptedData),
            time: new Date(block.timestamp * 1000).toLocaleString(),
            txHash: e.transactionHash,
          };
        })
      );
      setHistory(processedHistory);
    } catch (err) {
      console.error(err);
      setHistory([]);
    }
  };

  // 主历史查询函数
  const fetchHistory = async () => {
    setHistory([]);
    setLoading(prev => ({ ...prev, history: true }));
    if (historySource === 'subgraph') {
      await fetchHistoryFromSubgraph();
    } else {
      await fetchHistoryFromChain();
    }
    setLoading(prev => ({ ...prev, history: false }));
  };

  // --- 5. 渲染 JSX ---
  return (
    <div className="container">
      <header>
        <h1>Sepolia ZeroTransfer</h1>
        <p>智能合约转账 + The Graph数据索引工具</p>
      </header>
      
      {/* 钱包连接 */}
      <div className="card">
        <h3>账户信息</h3>
        {isActive ? (
          <div className="account-info">
            <p><strong>状态:</strong> <span className="status success-chip">已连接</span></p>
            <p><strong>地址:</strong> <span className="address-chip">{formatAddress(account)}</span></p>
            <p><strong>余额:</strong> {parseFloat(balance).toFixed(4)} ETH</p>
          </div>
        ) : (
          <div>
            <p>请连接您的钱包以使用全部功能。</p>
            <button onClick={openWalletModal}>
              连接钱包
            </button>
          </div>
        )}
      </div>

      {/* 发起转账 */}
      <div className="card">
        <h3>发起合约转账 (至 Zero Address)</h3>
        <div className="form-group">
          <label htmlFor="plaintext">输入明文 (将自动加密存储)</label>
          <textarea id="plaintext" rows="3" placeholder="例如: Hello Web3!" value={plaintext} onChange={(e) => setPlaintext(e.target.value)} />
        </div>
        <button onClick={sendTransaction} disabled={!isActive || loading.send || !plaintext.trim()}>
          {loading.send ? <>处理中...<span className="loading"></span></> : '发起转账 (仅Gas)'}
        </button>
        <div className={`status ${txStatus.type}`}>{txStatus.message}</div>
        {txResult.show && (
          <div className="tx-result">
            <p><strong>交易哈希:</strong> <a href={`https://sepolia.etherscan.io/tx/${txResult.hash}`} target="_blank" rel="noopener noreferrer" className="tx-link">{txResult.hash}</a></p>
          </div>
        )}
      </div>

      {/* 数据查询 (包含子图单笔查询) */}
      <div className="card">
        <h3>数据查询</h3>
        <div className="tab-buttons">
          <button className={`tab-button ${historySource === 'subgraph' ? 'active' : ''}`} onClick={() => setHistorySource('subgraph')}>从子图查询</button>
          <button className={`tab-button ${historySource === 'chain' ? 'active' : ''}`} onClick={() => setHistorySource('chain')}>从链上查询</button>
        </div>

        {historySource === 'subgraph' ? (
          <div className="tab-content">
            <h4>交易哈希查询 (解密数据)</h4>
            <div className="form-group">
              <label htmlFor="graphTxHash">输入交易哈希</label>
              <input type="text" id="graphTxHash" placeholder="粘贴转账成功后的交易哈希" value={graphTxHash} onChange={(e) => setGraphTxHash(e.target.value)} />
            </div>
            <button onClick={queryTransactionFromGraph} disabled={loading.query}>
                {loading.query ? <>查询中...<span className="loading"></span></> : '查询并解密'}
            </button>
            <div className={`status ${decryptedResult.type}`}>{decryptedResult.message.split('\n').map((line, i) => <span key={i}>{line}<br/></span>)}</div>
          </div>
        ) : (
          <div className="tab-content">
             <h4>从链上查询</h4>
             <p>链上查询将通过 Infura 节点直接读取区块链事件日志。数据最实时，但可能比子图稍慢。点击下方“查询交易历史”即可开始。</p>
          </div>
        )}
      </div>

      {/* 交易历史 */}
      <div className="card">
        <h3>交易历史记录</h3>
        <div className="history-header">
           <p>当前数据源: <span className="source-chip">{historySource === 'subgraph' ? 'The Graph 子图' : 'Sepolia 链上事件'}</span></p>
           <button onClick={fetchHistory} disabled={loading.history}>
            {loading.history ? <>加载中...<span className="loading"></span></> : '查询交易历史'}
           </button>
        </div>
        <div className="history-container">
          {loading.history ? (
             <div className="loading-state">查询中，请稍候...</div>
          ) : history.length === 0 ? (
            <div className="empty-state">
              <p>暂无交易记录，或点击上方按钮查询。</p>
            </div>
          ) : (
            <table className="history-table">
              <thead>
                <tr><th>发起地址</th><th>接收地址</th><th>明文数据</th><th>交易时间</th><th>交易哈希</th></tr>
              </thead>
              <tbody>
                {history.map((t, i) => (
                  <tr key={i}>
                    <td>{formatAddress(t.from)}</td>
                    <td>{formatAddress(t.to)}</td>
                    <td>{t.decrypted}</td>
                    <td>{t.time}</td>
                    <td><a href={`https://sepolia.etherscan.io/tx/${t.txHash}`} target="_blank" rel="noopener noreferrer" className="tx-link">{t.txHash.slice(0, 10)}...</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default Web3Crypto;
