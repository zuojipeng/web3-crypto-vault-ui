import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import Web3Crypto from './Web3Crypto';
import RedPacket from './RedPacket';
import { useWeb3 } from './components/Web3Provider';
import ConnectButton from './components/ConnectButton';
import WalletModal from './components/WalletModal';
import AccountModal from './components/AccountModal';
import './App.css';

// 导航组件
const Navigation = () => {
  const location = useLocation();

  return (
    <nav className="nav-container">
      <div className="nav-links">
        <Link
          to="/"
          className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
        >
          🔄 加密转账
        </Link>
        <Link
          to="/redpacket"
          className={`nav-link ${location.pathname === '/redpacket' ? 'active' : ''}`}
        >
          🧧 抢红包
        </Link>
      </div>

      {/* 使用新的 ConnectButton 组件 */}
      <ConnectButton />
    </nav>
  );
};

function App() {
  return (
    <Router>
      <div className="App">
        <Navigation />
        <Routes>
          <Route path="/" element={<Web3Crypto />} />
          <Route path="/redpacket" element={<RedPacket />} />
        </Routes>
        
        {/* 钱包选择和账户详情模态框 */}
        <WalletModal />
        <AccountModal />
      </div>
    </Router>
  );
}

export default App;