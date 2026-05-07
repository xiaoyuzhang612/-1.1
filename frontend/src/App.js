import React, { useState } from 'react';
import { HashRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import ScanPage from './pages/ScanPage';
import InstructionPage from './pages/InstructionPage';
import SafetyPage from './pages/SafetyPage';
import VoicePage from './pages/VoicePage';
import SmartPage from './pages/SmartPage';
import './styles/App.css';

const NAV_ITEMS = [
  { path: '/', icon: '💊', label: '药箱首页' },
  { path: '/scan', icon: '📸', label: '拍照识药' },
  { path: '/instruction', icon: '📄', label: '说明书解读' },
  { path: '/safety', icon: '🛡️', label: '用药安全' },
  { path: '/voice', icon: '🎙️', label: '语音助手' },
  { path: '/smart', icon: '📊', label: '智能管理' },
];

function Sidebar({ open, onClose }) {
  const location = useLocation();

  return (
    <>
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <h1>智能药箱</h1>
          <p>AI-Powered Medicine Cabinet</p>
        </div>
        <nav className="sidebar-nav">
          <div className="sidebar-section-label">主菜单</div>
          {NAV_ITEMS.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${location.pathname === item.path ? 'active' : ''}`}
              onClick={onClose}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="sidebar-overlay" onClick={onClose} />
    </>
  );
}

function MobileHeader({ onMenuClick }) {
  const location = useLocation();
  const current = NAV_ITEMS.find(i => i.path === location.pathname);

  return (
    <div className="mobile-header">
      <button className="menu-btn" onClick={onMenuClick}>☰</button>
      <h1>{current ? current.label : '智能药箱'}</h1>
    </div>
  );
}

function MobileBottomNav() {
  const location = useLocation();
  const mobileNav = NAV_ITEMS.filter((_, i) => i < 5);

  return (
    <nav className="bottom-nav">
      {mobileNav.map(item => (
        <Link
          key={item.path}
          to={item.path}
          className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
        >
          <span className="nav-icon">{item.icon}</span>
          <span>{item.label.slice(0, 2)}</span>
        </Link>
      ))}
    </nav>
  );
}

function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-layout">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <MobileHeader onMenuClick={() => setSidebarOpen(true)} />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/scan" element={<ScanPage />} />
          <Route path="/instruction" element={<InstructionPage />} />
          <Route path="/safety" element={<SafetyPage />} />
          <Route path="/voice" element={<VoicePage />} />
          <Route path="/smart" element={<SmartPage />} />
        </Routes>
      </main>
      <MobileBottomNav />
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppLayout />
    </HashRouter>
  );
}
