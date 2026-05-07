import React, { useState, useEffect } from 'react';
import { getDrugs, getFamily, checkInteraction, checkContraindication, consultMedication } from '../api';

export default function SafetyPage() {
  const [tab, setTab] = useState('interaction');
  const [drugs, setDrugs] = useState([]);
  const [family, setFamily] = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  // Interaction
  const [selectedDrugs, setSelectedDrugs] = useState([]);
  // Contraindication
  const [selectedMember, setSelectedMember] = useState(null);
  const [selectedDrug, setSelectedDrug] = useState(null);
  // Consult
  const [symptoms, setSymptoms] = useState('');

  useEffect(() => {
    async function load() {
      const [drugsRes, familyRes] = await Promise.all([getDrugs(), getFamily()]);
      setDrugs(drugsRes.data);
      setFamily(familyRes.data);
    }
    load();
  }, []);

  async function handleCheckInteraction() {
    if (selectedDrugs.length < 2) return;
    setLoading(true); setResult(null);
    try {
      const res = await checkInteraction(selectedDrugs);
      setResult(res.data);
    } catch (e) { setResult({ error: e.response?.data?.error || '检测失败' }); }
    setLoading(false);
  }

  async function handleCheckContraindication() {
    if (!selectedMember || !selectedDrug) return;
    setLoading(true); setResult(null);
    try {
      const res = await checkContraindication(selectedMember, selectedDrug);
      setResult(res.data);
    } catch (e) { setResult({ error: e.response?.data?.error || '检测失败' }); }
    setLoading(false);
  }

  async function handleConsult() {
    if (!symptoms.trim()) return;
    setLoading(true); setResult(null);
    try {
      const res = await consultMedication(symptoms);
      setResult(res.data);
    } catch (e) { setResult({ error: e.response?.data?.error || '咨询失败' }); }
    setLoading(false);
  }

  return (
    <div className="main-content-inner">
      <div className="page-header">
        <h1>🛡️ 用药安全</h1>
        <p>AI守护您的用药安全，检测冲突与禁忌</p>
      </div>

      <div className="tabs">
        <button className={`tab ${tab === 'interaction' ? 'active' : ''}`} onClick={() => { setTab('interaction'); setResult(null); }}>
          药物冲突检测
        </button>
        <button className={`tab ${tab === 'contraindication' ? 'active' : ''}`} onClick={() => { setTab('contraindication'); setResult(null); }}>
          禁忌症扫描
        </button>
        <button className={`tab ${tab === 'consult' ? 'active' : ''}`} onClick={() => { setTab('consult'); setResult(null); }}>
          智能用药咨询
        </button>
      </div>

      <div className="page-two-col">
        {/* Left: Action Panel */}
        <div className="page-action-panel">
          {tab === 'interaction' && (
            <>
              <div className="card-title">选择药品 (至少2种)</div>
              <div className="chip-group">
                {drugs.map(d => (
                  <span
                    key={d.id}
                    className={`chip ${selectedDrugs.includes(d.id) ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedDrugs(prev =>
                        prev.includes(d.id) ? prev.filter(id => id !== d.id) : [...prev, d.id]
                      );
                    }}
                  >{d.name}</span>
                ))}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 16 }}>
                已选 {selectedDrugs.length} 种药品
              </div>
              <button className="btn-primary" disabled={selectedDrugs.length < 2 || loading} onClick={handleCheckInteraction}>
                {loading ? 'AI分析中...' : '🔍 检测药物冲突'}
              </button>
            </>
          )}

          {tab === 'contraindication' && (
            <>
              <div className="card-title">选择家庭成员</div>
              <div className="chip-group">
                {family.map(m => (
                  <span
                    key={m.id}
                    className={`chip ${selectedMember === m.id ? 'selected' : ''}`}
                    onClick={() => setSelectedMember(m.id)}
                  >{m.avatar} {m.name}</span>
                ))}
              </div>
              <div className="card-title" style={{ marginTop: 16 }}>选择药品</div>
              <div className="chip-group">
                {drugs.map(d => (
                  <span
                    key={d.id}
                    className={`chip ${selectedDrug === d.id ? 'selected' : ''}`}
                    onClick={() => setSelectedDrug(d.id)}
                  >{d.name}</span>
                ))}
              </div>
              <button className="btn-primary" disabled={(!selectedMember || !selectedDrug) || loading} onClick={handleCheckContraindication} style={{ marginTop: 12 }}>
                {loading ? 'AI分析中...' : '🔍 扫描禁忌'}
              </button>
            </>
          )}

          {tab === 'consult' && (
            <>
              <div className="card-title">描述您的症状</div>
              <textarea
                className="input-box"
                rows={4}
                placeholder="例如：我感冒了，流鼻涕，家里有感冒灵和布洛芬"
                value={symptoms}
                onChange={e => setSymptoms(e.target.value)}
              />
              <button className="btn-primary" disabled={!symptoms.trim() || loading} onClick={handleConsult} style={{ marginTop: 12 }}>
                {loading ? 'AI分析中...' : '💬 获取用药建议'}
              </button>
            </>
          )}
        </div>

        {/* Right: Result Panel */}
        <div className="page-result-panel">
          {loading && (
            <div className="loading-container">
              <div className="loading-dots"><span></span><span></span><span></span></div>
              <p style={{ marginTop: 12 }}>AI正在分析...</p>
            </div>
          )}

          {result && !loading && !result.error && !result.result && (
            <div className="ai-result">
              <h3>🛡️ 检测结果</h3>
              {result.risk_level && (
                <div style={{ marginBottom: 16 }}>
                  <span className={`risk-badge risk-${
                    result.risk_level === '高风险' ? 'high' :
                    result.risk_level === '中风险' ? 'medium' :
                    result.risk_level === '低风险' ? 'low' : 'safe'
                  }`}>
                    {result.risk_level}
                  </span>
                </div>
              )}
              {result.interactions && result.interactions.map((item, i) => (
                <div key={i} className="interaction-item">
                  <div className="pair-name">{item.drug_pair}</div>
                  <div className="pair-risk">风险：{item.risk}</div>
                  <div className="pair-mechanism">机制：{item.mechanism}</div>
                </div>
              ))}
              {result.conflicts && result.conflicts.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontWeight: 700, marginBottom: 8 }}>冲突详情</div>
                  {result.conflicts.map((c, i) => (
                    <div key={i} style={{ padding: '8px 14px', background: 'var(--danger-light)', borderRadius: 10, marginBottom: 6, fontSize: 13, color: 'var(--danger)' }}>
                      ⚠️ {c}
                    </div>
                  ))}
                </div>
              )}
              {result.suggestion && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>💡 建议</div>
                  <div className="result-content">{result.suggestion}</div>
                </div>
              )}
              {result.drug_name && result.member_name && (
                <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-light)' }}>
                  检测：{result.member_name} ↔ {result.drug_name}
                </div>
              )}
            </div>
          )}

          {result && !loading && result.result && (
            <div className="ai-result">
              <h3>💬 用药建议</h3>
              <div className="result-content">{result.result}</div>
            </div>
          )}

          {result && !loading && result.error && (
            <div className="ai-result">
              <p style={{ color: 'var(--danger)' }}>{result.error}</p>
            </div>
          )}

          {!result && !loading && (
            <div className="empty-state">
              <div className="empty-icon">🛡️</div>
              <p>选择条件并开始检测，结果将在此显示</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
