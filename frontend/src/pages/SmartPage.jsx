import React, { useState, useEffect } from 'react';
import { restockSuggestion, communitySuggestion, getDrugs } from '../api';

export default function SmartPage() {
  const [tab, setTab] = useState('restock');
  const [loading, setLoading] = useState(false);
  const [restockResult, setRestockResult] = useState(null);
  const [communityResult, setCommunityResult] = useState(null);
  const [drugs, setDrugs] = useState([]);

  useEffect(() => {
    getDrugs().then(res => setDrugs(res.data)).catch(() => {});
  }, []);

  async function handleRestock() {
    setLoading(true);
    try {
      const res = await restockSuggestion();
      setRestockResult(res.data);
    } catch (e) { setRestockResult({ error: e.response?.data?.error || '获取建议失败' }); }
    setLoading(false);
  }

  async function handleCommunity() {
    setLoading(true);
    try {
      const res = await communitySuggestion();
      setCommunityResult(res.data);
    } catch (e) { setCommunityResult({ error: e.response?.data?.error || '获取建议失败' }); }
    setLoading(false);
  }

  return (
    <div className="main-content-inner">
      <div className="page-header">
        <h1>📊 智能管理</h1>
        <p>AI驱动的药箱管理和社区药品共享</p>
      </div>

      <div className="tabs">
        <button className={`tab ${tab === 'restock' ? 'active' : ''}`} onClick={() => setTab('restock')}>
          智能补货
        </button>
        <button className={`tab ${tab === 'community' ? 'active' : ''}`} onClick={() => setTab('community')}>
          社区置换
        </button>
        <button className={`tab ${tab === 'inventory' ? 'active' : ''}`} onClick={() => setTab('inventory')}>
          库存一览
        </button>
      </div>

      {/* Inventory tab */}
      {tab === 'inventory' && (
        <div>
          <div className="card">
            <div className="card-title">📦 当前库存</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
              {drugs.map(d => (
                <div key={d.id} style={{
                  padding: '14px 16px',
                  background: d.is_expired ? 'var(--danger-light)' : d.is_expiring_soon ? 'var(--warning-light)' : 'var(--border-light)',
                  borderRadius: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{d.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-light)', marginTop: 2 }}>
                      有效期至 {d.expiry_date || '未知'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{
                      fontSize: 18,
                      fontWeight: 800,
                      color: d.quantity <= 1 ? 'var(--warning)' : 'var(--text)'
                    }}>
                      {d.quantity}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-light)' }}>盒</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Restock tab */}
      {tab === 'restock' && (
        <div className="page-two-col">
          <div className="page-action-panel">
            <div className="card-title">📦 当前库存概况</div>
            {drugs.map(d => (
              <div key={d.id} style={{
                display: 'flex', justifyContent: 'space-between', padding: '8px 0',
                borderBottom: '1px solid var(--border-light)', fontSize: 13
              }}>
                <span>{d.name}</span>
                <span style={{
                  color: d.is_expired ? 'var(--danger)' :
                    d.is_expiring_soon ? 'var(--warning)' :
                    d.quantity <= 1 ? 'var(--warning)' : 'var(--text-light)'
                }}>
                  {d.quantity}盒
                  {d.is_expired ? ' 🚨' : d.is_expiring_soon ? ' ⚠️' : ''}
                </span>
              </div>
            ))}
            <button className="btn-primary" disabled={loading} onClick={handleRestock} style={{ marginTop: 16 }}>
              {loading ? 'AI分析中...' : '🤖 获取补货建议'}
            </button>
          </div>

          <div className="page-result-panel">
            {loading && (
              <div className="loading-container">
                <div className="loading-dots"><span></span><span></span><span></span></div>
                <p style={{ marginTop: 12 }}>AI正在分析用药规律...</p>
              </div>
            )}
            {restockResult && !loading && !restockResult.error && (
              <>
                {restockResult.urgent_restock && restockResult.urgent_restock.length > 0 && (
                  <div className="smart-card">
                    <div className="card-header">
                      <span className="card-icon">🚨</span>
                      <h4>急需补货</h4>
                    </div>
                    <div className="card-body">
                      {restockResult.urgent_restock.map((item, i) => (
                        <div key={i} className="list-item">
                          <span>💊</span>
                          <span><strong>{item.name}</strong>：{item.reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {restockResult.seasonal_recommend && restockResult.seasonal_recommend.length > 0 && (
                  <div className="smart-card">
                    <div className="card-header">
                      <span className="card-icon">🌸</span>
                      <h4>季节性推荐</h4>
                    </div>
                    <div className="card-body">
                      {restockResult.seasonal_recommend.map((item, i) => (
                        <div key={i} className="list-item">
                          <span>🌿</span>
                          <span><strong>{item.name}</strong>：{item.reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {restockResult.priority_order && (
                  <div className="smart-card">
                    <div className="card-header">
                      <span className="card-icon">📋</span>
                      <h4>补货优先级</h4>
                    </div>
                    <div className="card-body">
                      {restockResult.priority_order.map((item, i) => (
                        <div key={i} className="list-item">
                          <span style={{ color: 'var(--primary)', fontWeight: 800, width: 20 }}>{i + 1}</span>
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {restockResult.raw && (
                  <div className="ai-result">
                    <h3>🤖 AI建议</h3>
                    <div className="result-content">{restockResult.raw}</div>
                  </div>
                )}
              </>
            )}
            {restockResult && restockResult.error && (
              <div className="ai-result"><p style={{ color: 'var(--danger)' }}>{restockResult.error}</p></div>
            )}
            {!restockResult && !loading && (
              <div className="empty-state">
                <div className="empty-icon">📊</div>
                <p>点击获取补货建议，AI将分析您的用药规律</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Community tab */}
      {tab === 'community' && (
        <div className="page-two-col">
          <div className="page-action-panel">
            <div className="card-title">🏘️ 社区药品共享</div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.6 }}>
              AI发现即将过期的未拆封药品，建议通过社区共享给急需的人。
              模拟社区药品置换功能。
            </p>
            <button className="btn-primary" disabled={loading} onClick={handleCommunity}>
              {loading ? 'AI分析中...' : '🏘️ 获取社区置换建议'}
            </button>
          </div>

          <div className="page-result-panel">
            {loading && (
              <div className="loading-container">
                <div className="loading-dots"><span></span><span></span><span></span></div>
                <p style={{ marginTop: 12 }}>AI正在分析社区置换方案...</p>
              </div>
            )}
            {communityResult && !loading && !communityResult.error && (
              <>
                {communityResult.shareable && communityResult.shareable.length > 0 && (
                  <div className="smart-card">
                    <div className="card-header">
                      <span className="card-icon">🤝</span>
                      <h4>可共享药品</h4>
                    </div>
                    <div className="card-body">
                      {communityResult.shareable.map((item, i) => (
                        <div key={i} className="list-item">
                          <span>💊</span>
                          <span>
                            <strong>{item.name}</strong>（有效期：{item.expiry}）
                            <br /><span style={{ color: 'var(--text-light)' }}>{item.reason}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {communityResult.community_need && (
                  <div className="smart-card">
                    <div className="card-header">
                      <span className="card-icon">🏘️</span>
                      <h4>社区常见需求</h4>
                    </div>
                    <div className="card-body">
                      {communityResult.community_need.map((need, i) => (
                        <div key={i} className="list-item">
                          <span>📌</span>
                          <span>{need}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {communityResult.suggestion && (
                  <div className="ai-result">
                    <h3>💡 社区建议</h3>
                    <div className="result-content">{communityResult.suggestion}</div>
                  </div>
                )}
              </>
            )}
            {communityResult && communityResult.error && (
              <div className="ai-result"><p style={{ color: 'var(--danger)' }}>{communityResult.error}</p></div>
            )}
            {!communityResult && !loading && (
              <div className="empty-state">
                <div className="empty-icon">🏘️</div>
                <p>点击获取社区置换建议</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
