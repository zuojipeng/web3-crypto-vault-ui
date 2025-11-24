import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from './components/Web3Provider';
import RedPacketABI from './abis/RedPacketABI.json';
import './Web3Crypto.css';

const RedPacket = () => {
  const {
    account,
    balance,
    ensName,
    isActive,
    formatAddress,
    formatBalance,
    getSigner,
  } = useWeb3();

  // 兼容旧代码的别名
  const isConnected = isActive;
  const [signer, setSigner] = useState(null);

  // 红包合约地址 - 你部署的真实地址
  const RED_PACKET_CONTRACT_ADDRESS = '0x2fAe9dd13Ac741429bdE800C656D6f3013fFfA0C';

  // 状态管理
  const [totalAmount, setTotalAmount] = useState('');
  const [packetCount, setPacketCount] = useState('');
  const [message, setMessage] = useState('');
  const [packetId, setPacketId] = useState('');
  const [myRedPackets, setMyRedPackets] = useState([]);
  const [selectedPacket, setSelectedPacket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [createdPacketId, setCreatedPacketId] = useState(null); // 新创建的红包ID
  const [myCreatedPackets, setMyCreatedPackets] = useState([]); // 我创建的红包历史
  const [loading, setLoading] = useState({
    create: false,
    grab: false,
    fetch: false,
    history: false
  });

  // 创建红包合约实例
  const getRedPacketContract = () => {
    if (!signer) return null;
    return new ethers.Contract(RED_PACKET_CONTRACT_ADDRESS, RedPacketABI, signer);
  };

  // 创建红包
  const createRedPacket = async (e) => {
    e.preventDefault();

    if (!isConnected) {
      showNotification('请先连接钱包', 'error');
      return;
    }

    if (!totalAmount || !packetCount || !message) {
      showNotification('请填写完整的红包信息', 'error');
      return;
    }

    if (parseFloat(totalAmount) <= 0 || parseInt(packetCount) <= 0) {
      showNotification('金额和数量必须大于0', 'error');
      return;
    }

    const contract = getRedPacketContract();
    if (!contract) {
      showNotification('合约初始化失败', 'error');
      return;
    }

    setLoading(prev => ({ ...prev, create: true }));

    try {
      const amountWei = ethers.parseEther(totalAmount);
      const tx = await contract.createRedPacket(
        amountWei,
        parseInt(packetCount),
        message,
        { value: amountWei }
      );

      showNotification('红包创建中，等待交易确认...', 'info');
      const receipt = await tx.wait();

      // 从事件中提取红包 ID
      let newPacketId = null;
      for (const log of receipt.logs) {
        try {
          const parsed = contract.interface.parseLog({
            topics: log.topics,
            data: log.data
          });
          if (parsed && parsed.name === 'RedPacketCreated') {
            newPacketId = parsed.args.packetId.toString();
            break;
          }
        } catch (e) {
          // 忽略解析失败的日志
        }
      }

      if (newPacketId) {
        setCreatedPacketId(newPacketId);
        showNotification(`🧧 红包创建成功！红包ID: ${newPacketId}`, 'success');
      } else {
        showNotification('🧧 红包创建成功！', 'success');
      }

      // 清空表单
      setTotalAmount('');
      setPacketCount('');
      setMessage('');

    } catch (error) {
      console.error('创建红包失败:', error);
      showNotification(`创建红包失败: ${error.message}`, 'error');
    } finally {
      setLoading(prev => ({ ...prev, create: false }));
    }
  };

  // 抢红包
  const grabRedPacket = async (packetIdToGrab) => {
    if (!isConnected) {
      showNotification('请先连接钱包', 'error');
      return;
    }

    const contract = getRedPacketContract();
    if (!contract) {
      showNotification('合约初始化失败', 'error');
      return;
    }

    setLoading(prev => ({ ...prev, grab: true }));

    try {
      const tx = await contract.grabRedPacket(packetIdToGrab);

      showNotification('抢红包中，等待交易确认...', 'info');
      const receipt = await tx.wait();

      // 解析事件获取抢到的金额
      const claimedEvent = receipt.logs?.find(log => {
        try {
          const parsed = contract.interface.parseLog(log);
          return parsed.name === 'RedPacketClaimed';
        } catch {
          return false;
        }
      });

      if (claimedEvent) {
        const parsed = contract.interface.parseLog(claimedEvent);
        const claimedAmount = ethers.formatEther(parsed.args.amount);
        showNotification(`🎉 恭喜抢到 ${claimedAmount} ETH！`, 'success');
      }

      // 刷新数据
      await fetchMyRedPackets();
      if (selectedPacket) {
        await fetchPacketInfo(packetIdToGrab);
      }

    } catch (error) {
      console.error('抢红包失败:', error);
      let errorMsg = '抢红包失败';

      if (error.message.includes('AlreadyClaimed')) {
        errorMsg = '你已经抢过这个红包了！';
      } else if (error.message.includes('RedPacketFinished')) {
        errorMsg = '红包已经被抢完了！';
      } else if (error.message.includes('RedPacketExpired')) {
        errorMsg = '红包已过期！';
      } else {
        errorMsg = `抢红包失败: ${error.message}`;
      }

      showNotification(errorMsg, 'error');
    } finally {
      setLoading(prev => ({ ...prev, grab: false }));
    }
  };

  // 查询红包信息
  const fetchPacketInfo = async (id) => {
    const contract = getRedPacketContract();
    if (!contract || !account) return;

    try {
      const packetInfo = await contract.getRedPacketInfo(id);
      const hasClaimed = await contract.hasUserClaimed(id, account);

      setSelectedPacket({
        packetId: id,
        creator: packetInfo.creator,
        totalAmount: ethers.formatEther(packetInfo.totalAmount),
        packetCount: packetInfo.packetCount.toString(),
        claimedCount: packetInfo.claimedCount.toString(),
        remainingAmount: ethers.formatEther(packetInfo.remainingAmount),
        message: packetInfo.message,
        createdAt: new Date(Number(packetInfo.createdAt) * 1000).toLocaleString(),
        isActive: packetInfo.isActive,
        hasClaimed
      });
    } catch (error) {
      console.error('查询红包信息失败:', error);
      showNotification('查询红包信息失败', 'error');
    }
  };

  // 获取我的红包（修复版）
  const fetchMyRedPackets = async () => {
    if (!isConnected) return;

    const contract = getRedPacketContract();
    if (!contract) return;

    setLoading(prev => ({ ...prev, fetch: true }));

    try {
      // 尝试调用 getMyRedPackets，如果失败就提示用户手动输入 ID
      try {
        const packets = await contract.getMyRedPackets();

        const formattedPackets = packets.map(packet => ({
          packetId: packet.packetId.toString(),
          creator: packet.creator,
          totalAmount: ethers.formatEther(packet.totalAmount),
          packetCount: packet.packetCount.toString(),
          claimedCount: packet.claimedCount.toString(),
          remainingAmount: ethers.formatEther(packet.remainingAmount),
          message: packet.message,
          createdAt: new Date(Number(packet.createdAt) * 1000).toLocaleString(),
          isActive: packet.isActive,
          hasClaimed: packet.hasClaimed
        }));

        setMyRedPackets(formattedPackets);
      } catch (contractError) {
        console.log('合约不支持 getMyRedPackets 方法，请手动输入红包ID');
        showNotification('提示：请手动输入红包ID查询或抢红包', 'info');
        setMyRedPackets([]);
      }
    } catch (error) {
      console.error('获取红包列表失败:', error);
      setMyRedPackets([]);
    } finally {
      setLoading(prev => ({ ...prev, fetch: false }));
    }
  };

  // 显示通知
  const showNotification = (message, type = 'info') => {
    const id = Date.now();
    const notification = { id, message, type };

    setNotifications(prev => [...prev, notification]);

    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  };

  // 查询我创建的红包历史（通过事件）
  const fetchMyCreatedPackets = async () => {
    if (!isConnected || !account) return;

    const contract = getRedPacketContract();
    if (!contract) return;

    setLoading(prev => ({ ...prev, history: true }));

    try {
      // 查询 RedPacketCreated 事件，过滤出当前账户创建的
      const filter = contract.filters.RedPacketCreated(null, account);
      const events = await contract.queryFilter(filter, -10000, 'latest'); // 查询最近10000个区块

      const packets = events.map(event => ({
        packetId: event.args.packetId.toString(),
        totalAmount: ethers.formatEther(event.args.totalAmount),
        packetCount: event.args.packetCount.toString(),
        message: event.args.message,
        blockNumber: event.blockNumber,
        txHash: event.transactionHash
      }));

      // 按区块号倒序排列（最新的在前面）
      packets.sort((a, b) => b.blockNumber - a.blockNumber);

      setMyCreatedPackets(packets);
      showNotification(`找到 ${packets.length} 个红包记录`, 'success');
    } catch (error) {
      console.error('查询红包历史失败:', error);
      showNotification('查询红包历史失败', 'error');
    } finally {
      setLoading(prev => ({ ...prev, history: false }));
    }
  };

  // 监听红包事件
  useEffect(() => {
    if (!signer || !isConnected) return;

    const contractInstance = getRedPacketContract();
    if (!contractInstance) return;

    // 监听红包创建事件
    contractInstance.on('RedPacketCreated', (packetId, creator, totalAmount, packetCount, message) => {
      if (creator.toLowerCase() === account.toLowerCase()) {
        showNotification(`你的红包 #${packetId} 创建成功！`, 'success');
      }
    });

    // 监听红包被抢事件
    contractInstance.on('RedPacketClaimed', (packetId, claimer, amount, remainingAmount) => {
      if (claimer.toLowerCase() === account.toLowerCase()) {
        showNotification(`你抢到了 ${ethers.formatEther(amount)} ETH！`, 'success');
      }
    });

    // 监听红包结束事件
    contractInstance.on('RedPacketFinished', (packetId) => {
      showNotification(`红包 #${packetId} 已被抢完！`, 'info');
    });

    return () => {
      contractInstance.removeAllListeners();
    };
  }, [signer, account, isConnected]);

  // 获取 signer
  useEffect(() => {
    const loadSigner = async () => {
      if (isActive && account) {
        const ethSigner = await getSigner();
        setSigner(ethSigner);
      } else {
        setSigner(null);
      }
    };
    loadSigner();
  }, [isActive, account, getSigner]);

  // 连接钱包后获取红包列表（注释掉，改为手动查询）
  // useEffect(() => {
  //   if (isConnected && signer) {
  //     fetchMyRedPackets();
  //   }
  // }, [isConnected, signer]);

  return (
    <div className="container">
      <header>
        <h1>🧧 链上抢红包</h1>
        <p>基于智能合约的去中心化红包系统</p>
      </header>

      {/* 通知组件 */}
      {notifications.map(notification => (
        <div key={notification.id} className={`notification ${notification.type}`}>
          {notification.message}
        </div>
      ))}

      {/* 红包操作区域 */}
      <div className="red-packet-container">
        {/* 发红包 */}
        <div className="card red-packet-form">
          <h3>🎁 发红包</h3>
          <form onSubmit={createRedPacket}>
            <div className="form-group">
              <label>红包总金额 (ETH)</label>
              <input
                type="number"
                step="0.001"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                placeholder="输入红包总金额"
                disabled={!isConnected || loading.create}
              />
            </div>
            <div className="form-group">
              <label>红包个数</label>
              <input
                type="number"
                min="1"
                value={packetCount}
                onChange={(e) => setPacketCount(e.target.value)}
                placeholder="输入红包个数"
                disabled={!isConnected || loading.create}
              />
            </div>
            <div className="form-group">
              <label>祝福语</label>
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="输入祝福语"
                disabled={!isConnected || loading.create}
              />
            </div>
            <button
              type="submit"
              className="red-packet-btn"
              disabled={!isConnected || loading.create}
            >
              {loading.create ? '创建中...' : '发红包'}
            </button>
          </form>

          {/* 显示新创建的红包ID */}
          {createdPacketId && (
            <div style={{
              marginTop: '20px',
              padding: '15px',
              background: 'rgba(255,255,255,0.2)',
              borderRadius: '12px',
              border: '2px solid rgba(255,255,255,0.4)'
            }}>
              <h4 style={{ color: 'white', marginTop: 0 }}>✅ 红包创建成功！</h4>
              <p style={{ color: 'white', fontSize: '0.9rem', margin: '10px 0' }}>
                <strong>红包ID:</strong>
              </p>
              <div style={{
                background: 'rgba(255,255,255,0.9)',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '1.5rem',
                fontWeight: 'bold',
                color: '#ff6b6b',
                textAlign: 'center',
                marginBottom: '10px'
              }}>
                {createdPacketId}
              </div>
              <p style={{ color: 'white', fontSize: '0.85rem', marginBottom: '10px' }}>
                💡 将此ID分享给朋友，让他们抢红包！
              </p>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(createdPacketId);
                  showNotification('红包ID已复制到剪贴板', 'success');
                }}
                style={{
                  width: '100%',
                  padding: '10px',
                  background: 'white',
                  color: '#ff6b6b',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                📋 复制红包ID
              </button>
            </div>
          )}
        </div>

        {/* 抢红包 */}
        <div className="card red-packet-grab">
          <h3>🎯 抢红包</h3>
          <div className="form-group">
            <label>红包ID</label>
            <input
              type="number"
              value={packetId}
              onChange={(e) => setPacketId(e.target.value)}
              placeholder="输入红包ID"
              disabled={!isConnected || loading.grab}
            />
          </div>
          <div className="form-group">
            <button
              className="grab-btn red-packet-btn"
              onClick={() => packetId && grabRedPacket(packetId)}
              disabled={!isConnected || !packetId || loading.grab}
            >
              {loading.grab ? '抢取中...' : '抢红包'}
            </button>
            <button
              className="grab-btn red-packet-btn"
              onClick={() => packetId && fetchPacketInfo(packetId)}
              disabled={!isConnected || !packetId}
              style={{ marginLeft: '10px', background: '#f0f0f0', color: '#333' }}
            >
              查看红包
            </button>
          </div>

          {/* 显示选中红包信息 */}
          {selectedPacket && (
            <div style={{
              marginTop: '20px',
              padding: '15px',
              background: 'rgba(255,255,255,0.1)',
              borderRadius: '8px'
            }}>
              <h4>红包详情 #{selectedPacket.packetId}</h4>
              <p><strong>创建者:</strong> {formatAddress(selectedPacket.creator)}</p>
              <p><strong>总金额:</strong> {selectedPacket.totalAmount} ETH</p>
              <p><strong>红包个数:</strong> {selectedPacket.packetCount}</p>
              <p><strong>已抢个数:</strong> {selectedPacket.claimedCount}</p>
              <p><strong>剩余金额:</strong> {selectedPacket.remainingAmount} ETH</p>
              <p><strong>祝福语:</strong> {selectedPacket.message}</p>
              <p><strong>创建时间:</strong> {selectedPacket.createdAt}</p>
              <p><strong>状态:</strong> {
                selectedPacket.hasClaimed ? '已抢过' :
                !selectedPacket.isActive ? '已结束' :
                '进行中'
              }</p>
            </div>
          )}
        </div>
      </div>

      {/* 我创建的红包历史 */}
      {isConnected && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h3>📜 我创建的红包历史</h3>
          <button 
            onClick={fetchMyCreatedPackets} 
            disabled={loading.history}
            style={{ marginBottom: '1rem' }}
          >
            {loading.history ? '查询中...' : '🔍 查询我创建的红包'}
          </button>

          {myCreatedPackets.length > 0 && (
            <div className="history-list" style={{ marginTop: '1rem' }}>
              {myCreatedPackets.map((packet, index) => (
                <div key={index} className="history-item" style={{
                  background: '#f8fafc',
                  border: '2px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '1rem',
                  marginBottom: '1rem'
                }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    marginBottom: '0.5rem'
                  }}>
                    <h4 style={{ 
                      margin: 0, 
                      color: '#ff6b6b',
                      fontSize: '1.5rem'
                    }}>
                      🧧 红包ID: {packet.packetId}
                    </h4>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(packet.packetId);
                        showNotification('红包ID已复制', 'success');
                      }}
                      style={{
                        padding: '0.5rem 1rem',
                        background: '#667eea',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontWeight: 'bold'
                      }}
                    >
                      📋 复制ID
                    </button>
                  </div>
                  <p><strong>💰 总金额:</strong> {packet.totalAmount} ETH</p>
                  <p><strong>🎁 红包数:</strong> {packet.packetCount} 个</p>
                  <p><strong>💬 祝福语:</strong> {packet.message}</p>
                  <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
                    <strong>📝 交易:</strong>{' '}
                    <a 
                      href={`https://sepolia.etherscan.io/tx/${packet.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#667eea' }}
                    >
                      查看详情 ↗
                    </a>
                  </p>
                </div>
              ))}
            </div>
          )}

          {!loading.history && myCreatedPackets.length === 0 && (
            <div className="empty-state">
              <p>暂无红包记录，点击上方按钮查询</p>
            </div>
          )}
        </div>
      )}

      {/* 我的红包列表 */}
      {isConnected && (
        <div className="card">
          <h3>📋 所有红包</h3>
          <button onClick={fetchMyRedPackets} disabled={loading.fetch}>
            {loading.fetch ? '刷新中...' : '刷新列表'}
          </button>

          {myRedPackets.length > 0 ? (
            <div className="history-list" style={{ marginTop: '20px' }}>
              {myRedPackets.map((packet, index) => (
                <div key={index} className="history-item">
                  <p><strong>红包ID:</strong> #{packet.packetId}</p>
                  <p><strong>祝福语:</strong> {packet.message}</p>
                  <p><strong>总金额:</strong> {packet.totalAmount} ETH</p>
                  <p><strong>状态:</strong> {packet.claimedCount}/{packet.packetCount} 已抢</p>
                  <p><strong>剩余:</strong> {packet.remainingAmount} ETH</p>
                  <p><strong>状态:</strong> {
                    packet.hasClaimed ? '✅ 已抢过' :
                    !packet.isActive ? '❌ 已结束' :
                    '🟢 进行中'
                  }</p>
                  <div style={{ marginTop: '10px' }}>
                    <button
                      onClick={() => grabRedPacket(packet.packetId)}
                      disabled={!packet.isActive || packet.hasClaimed}
                      style={{
                        background: packet.isActive && !packet.hasClaimed ? '#10b981' : '#94a3b8'
                      }}
                    >
                      {packet.hasClaimed ? '已抢过' : packet.isActive ? '抢红包' : '已结束'}
                    </button>
                    <button
                      onClick={() => fetchPacketInfo(packet.packetId)}
                      style={{ marginLeft: '10px' }}
                    >
                      查看详情
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>暂无红包记录</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RedPacket;