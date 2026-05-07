import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDrugs, getExpiringDrugs, getFamily, deleteDrug, updateDrug, addDrug, addFamilyMember, updateFamilyMember, deleteFamilyMember } from '../api';

const DRUG_EMOJIS = {
  '抗生素': '💊', '感冒药': '🤧', '止痛药': '💉', '降压药': '❤️',
  '降糖药': '🩸', '抗过敏药': '🤧', '营养补充': '🌟', '止咳药': '😮‍💨',
  '消化药': '🫁', '外用药': '🩹', '中成药': '🌿',
};

function getDrugEmoji(category) {
  return DRUG_EMOJIS[category] || '💊';
}

const CATEGORY_COLORS = {
  '抗生素': '#EF4444', '感冒药': '#F59E0B', '止痛药': '#8B5CF6', '降压药': '#EF4444',
  '降糖药': '#3B82F6', '抗过敏药': '#10B981', '营养补充': '#F59E0B', '止咳药': '#6366F1',
};

const AVATAR_OPTIONS = ['👤', '👨', '👩', '👴', '👵', '👦', '👧', '👶', '🧑', '🧔'];

const CATEGORY_OPTIONS = ['抗生素', '感冒药', '止痛药', '降压药', '降糖药', '抗过敏药', '营养补充', '止咳药', '消化药', '外用药', '中成药'];

const EMPTY_DRUG_FORM = {
  name: '', category: '', specification: '', dosage: '',
  production_date: '', expiry_date: '', contraindications: [],
  side_effects: '', instructions: '', quantity: 1, owner_id: null,
};

export default function Home() {
  const [drugs, setDrugs] = useState([]);
  const [expiringDrugs, setExpiringDrugs] = useState([]);
  const [family, setFamily] = useState([]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [detailDrug, setDetailDrug] = useState(null);

  // Family member editing state
  const [showFamilyModal, setShowFamilyModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null); // null = add new, object = edit
  const [memberForm, setMemberForm] = useState({ name: '', age: '', relation: '', avatar: '👤', health_tags: [] });
  const [healthTagInput, setHealthTagInput] = useState('');

  // Drug owner assignment state
  const [assigningOwner, setAssigningOwner] = useState(false);

  // Drug form state (manual add/edit)
  const [showDrugForm, setShowDrugForm] = useState(false);
  const [editingDrug, setEditingDrug] = useState(null);
  const [drugForm, setDrugForm] = useState({ ...EMPTY_DRUG_FORM });
  const [contraInput, setContraInput] = useState('');

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const [drugsRes, expiringRes, familyRes] = await Promise.all([
        getDrugs(), getExpiringDrugs(), getFamily()
      ]);
      setDrugs(drugsRes.data);
      setExpiringDrugs(expiringRes.data);
      setFamily(familyRes.data);
    } catch (e) { console.error(e); }
  }

  // Drug delete
  async function handleDelete(drugId, drugName) {
    if (!window.confirm(`确定要删除「${drugName}」吗？`)) return;
    try {
      await deleteDrug(drugId);
      setDetailDrug(null);
      loadData();
    } catch (e) {
      const msg = e.response?.data?.error || e.message;
      alert('删除失败：' + msg);
    }
  }

  // Drug owner assignment
  async function handleAssignOwner(drugId, ownerId) {
    try {
      await updateDrug(drugId, { owner_id: ownerId });
      setAssigningOwner(false);
      loadData();
      // Refresh detail drug
      const updated = drugs.find(d => d.id === drugId);
      if (updated) {
        const owner = family.find(m => m.id === ownerId);
        setDetailDrug({ ...updated, owner_id: ownerId, owner_name: owner ? owner.name : null });
      }
    } catch (e) {
      const msg = e.response?.data?.error || e.message;
      alert('分配失败：' + msg);
    }
  }

  // Family member CRUD
  function openAddMember() {
    setEditingMember(null);
    setMemberForm({ name: '', age: '', relation: '', avatar: '👤', health_tags: [] });
    setHealthTagInput('');
    setShowFamilyModal(true);
  }

  function openEditMember(member) {
    setEditingMember(member);
    const tags = member.health_tags || [];
    setMemberForm({
      name: member.name,
      age: member.age != null ? String(member.age) : '',
      relation: member.relation || '',
      avatar: member.avatar || '👤',
      health_tags: Array.isArray(tags) ? tags : [],
    });
    setHealthTagInput('');
    setShowFamilyModal(true);
  }

  function addTag() {
    const tag = healthTagInput.trim();
    if (!tag || memberForm.health_tags.includes(tag)) return;
    setMemberForm(prev => ({ ...prev, health_tags: [...prev.health_tags, tag] }));
    setHealthTagInput('');
  }

  function removeTag(tag) {
    setMemberForm(prev => ({ ...prev, health_tags: prev.health_tags.filter(t => t !== tag) }));
  }

  async function handleSaveMember() {
    if (!memberForm.name.trim()) { alert('请输入姓名'); return; }
    try {
      const submitData = {
        ...memberForm,
        age: memberForm.age === '' ? null : parseInt(memberForm.age),
      };
      if (editingMember) {
        await updateFamilyMember(editingMember.id, submitData);
      } else {
        await addFamilyMember(submitData);
      }
      setShowFamilyModal(false);
      loadData();
    } catch (e) {
      const msg = e.response?.data?.error || e.message;
      alert('保存失败：' + msg);
    }
  }

  async function handleDeleteMember(member) {
    if (!window.confirm(`确定要删除成员「${member.name}」吗？其名下药品将变为未分配。`)) return;
    try {
      await deleteFamilyMember(member.id);
      if (selectedMember === member.id) setSelectedMember(null);
      loadData();
    } catch (e) {
      const msg = e.response?.data?.error || e.message;
      alert('删除失败：' + msg);
    }
  }

  // Drug form
  function openAddDrug() {
    setEditingDrug(null);
    setDrugForm({ ...EMPTY_DRUG_FORM });
    setContraInput('');
    setShowDrugForm(true);
  }

  function openEditDrug(drug) {
    setEditingDrug(drug);
    setDrugForm({
      name: drug.name || '',
      category: drug.category || '',
      specification: drug.specification || '',
      dosage: drug.dosage || '',
      production_date: drug.production_date || '',
      expiry_date: drug.expiry_date || '',
      contraindications: drug.contraindications || [],
      side_effects: drug.side_effects || '',
      instructions: drug.instructions || '',
      quantity: drug.quantity || 1,
      owner_id: drug.owner_id || null,
    });
    setContraInput('');
    setDetailDrug(null);
    setShowDrugForm(true);
  }

  function addContra() {
    const v = contraInput.trim();
    if (!v || drugForm.contraindications.includes(v)) return;
    setDrugForm(prev => ({ ...prev, contraindications: [...prev.contraindications, v] }));
    setContraInput('');
  }

  function removeContra(v) {
    setDrugForm(prev => ({ ...prev, contraindications: prev.contraindications.filter(c => c !== v) }));
  }

  async function handleSaveDrug() {
    if (!drugForm.name.trim()) { alert('请输入药品名称'); return; }
    try {
      if (editingDrug) {
        await updateDrug(editingDrug.id, drugForm);
      } else {
        await addDrug(drugForm);
      }
      setShowDrugForm(false);
      loadData();
    } catch (e) {
      const msg = e.response?.data?.error || e.message;
      alert('保存失败：' + msg);
    }
  }

  const filteredDrugs = selectedMember
    ? drugs.filter(d => d.owner_id === selectedMember)
    : drugs;

  const expiredCount = drugs.filter(d => d.is_expired).length;
  const expiringCount = drugs.filter(d => d.is_expiring_soon && !d.is_expired).length;

  return (
    <div className="main-content-inner">
      {/* Header */}
      <div className="page-header">
        <h1>药箱总览</h1>
        <p>AI守护全家用药安全</p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue">💊</div>
          <div className="stat-value">{drugs.length}</div>
          <div className="stat-label">药品总数</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">👨‍👩‍👧‍👦</div>
          <div className="stat-value">{family.length}</div>
          <div className="stat-label">家庭成员</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon yellow">⚠️</div>
          <div className="stat-value">{expiringCount}</div>
          <div className="stat-label">即将过期</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon red">🚨</div>
          <div className="stat-value">{expiredCount}</div>
          <div className="stat-label">已过期</div>
        </div>
      </div>

      {/* Alerts */}
      {expiringDrugs.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <div className="section-header">
            <div className="section-title">⚠️ 预警提醒</div>
          </div>
          {expiringDrugs.map(d => (
            <div key={d.id} className={`alert-card ${d.is_expired ? 'danger' : 'warning'}`}>
              <span className="alert-icon">{d.is_expired ? '🚨' : '⚠️'}</span>
              <span className="alert-text">
                {d.is_expired ? '已过期' : '即将过期'}：{d.name}
                {d.expiry_date && `（${d.expiry_date}）`}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* AI Features */}
      <div className="section-header">
        <div className="section-title">AI 智能功能</div>
        <Link to="/voice" className="section-action">探索更多 →</Link>
      </div>
      <div className="features-grid">
        <Link to="/scan" className="feature-card">
          <div className="feature-icon scan">📸</div>
          <div className="feature-title">拍照识药</div>
          <div className="feature-desc">拍摄药盒照片，AI自动提取药品信息并录入药箱</div>
        </Link>
        <Link to="/instruction" className="feature-card">
          <div className="feature-icon instruction">📄</div>
          <div className="feature-title">说明书解读</div>
          <div className="feature-desc">上传说明书，AI提炼核心服用方法和禁忌</div>
        </Link>
        <Link to="/safety" className="feature-card">
          <div className="feature-icon safety">🛡️</div>
          <div className="feature-title">用药安全</div>
          <div className="feature-desc">检测药物冲突、扫描禁忌症、智能用药咨询</div>
        </Link>
        <Link to="/voice" className="feature-card">
          <div className="feature-icon voice">🎙️</div>
          <div className="feature-title">语音助手</div>
          <div className="feature-desc">语音提问用药问题，AI即时回答并朗读</div>
        </Link>
        <Link to="/smart" className="feature-card">
          <div className="feature-icon smart">📊</div>
          <div className="feature-title">智能管理</div>
          <div className="feature-desc">AI补货建议、社区药品置换与共享</div>
        </Link>
      </div>

      {/* Drug List */}
      <div className="section-header">
        <div className="section-title">我的药箱</div>
        <span className="section-action" onClick={openAddDrug}>+ 手动添加</span>
      </div>

      {/* Member filter with edit buttons */}
      <div className="chip-group" style={{ marginBottom: 16, alignItems: 'center' }}>
        <span
          className={`chip ${!selectedMember ? 'selected' : ''}`}
          onClick={() => setSelectedMember(null)}
        >全部</span>
        {family.map(m => (
          <span key={m.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span
              className={`chip ${selectedMember === m.id ? 'selected' : ''}`}
              onClick={() => setSelectedMember(m.id === selectedMember ? null : m.id)}
              style={{ marginRight: 0 }}
            >{m.avatar} {m.name}</span>
            <button
              onClick={(e) => { e.stopPropagation(); openEditMember(m); }}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 12, color: 'var(--text-light)', padding: '2px 4px',
                borderRadius: 4, lineHeight: 1,
              }}
              title="编辑成员"
            >✏️</button>
          </span>
        ))}
        <button
          className="chip"
          onClick={openAddMember}
          style={{ borderStyle: 'dashed', color: 'var(--primary)' }}
        >+ 添加成员</button>
      </div>

      {/* Drug cards */}
      {filteredDrugs.length > 0 ? (
        <div className="drug-grid">
          {filteredDrugs.map(drug => (
            <div key={drug.id} className="drug-card" onClick={() => { setDetailDrug(drug); setAssigningOwner(false); }}>
              {drug.is_expired && <span className="badge-expired">已过期</span>}
              {drug.is_expiring_soon && !drug.is_expired && <span className="badge-expiring">即将过期</span>}
              <div className="drug-header">
                <div className="drug-emoji" style={{
                  background: `${CATEGORY_COLORS[drug.category] || '#4F6AF6'}18`
                }}>
                  {getDrugEmoji(drug.category)}
                </div>
                <div className="drug-info">
                  <div className="drug-name">{drug.name}</div>
                  <span className="drug-category-tag" style={{
                    color: CATEGORY_COLORS[drug.category] || 'var(--primary)',
                    background: `${CATEGORY_COLORS[drug.category] || '#4F6AF6'}14`
                  }}>
                    {drug.category || '未分类'}
                  </span>
                </div>
              </div>
              <div className="drug-meta">
                <span className="drug-expiry">有效至 {drug.expiry_date || '未知'}</span>
                {drug.owner_name && <span className="drug-owner">{drug.owner_name}</span>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">📦</div>
          <p>药箱暂无药品</p>
          <Link to="/scan" className="section-action">点击拍照添加药品 →</Link>
        </div>
      )}

      {/* Drug detail modal */}
      {detailDrug && (
        <div className="modal-overlay" onClick={() => { setDetailDrug(null); setAssigningOwner(false); }}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2>{getDrugEmoji(detailDrug.category)} {detailDrug.name}</h2>
              <button className="modal-close" onClick={() => { setDetailDrug(null); setAssigningOwner(false); }}>✕</button>
            </div>
            <div className="info-row">
              <span className="label">分类</span>
              <span className="value">{detailDrug.category || '未分类'}</span>
            </div>
            <div className="info-row">
              <span className="label">规格</span>
              <span className="value">{detailDrug.specification || '-'}</span>
            </div>
            <div className="info-row">
              <span className="label">用法用量</span>
              <span className="value">{detailDrug.dosage || '-'}</span>
            </div>
            <div className="info-row">
              <span className="label">生产日期</span>
              <span className="value">{detailDrug.production_date || '-'}</span>
            </div>
            <div className="info-row">
              <span className="label">有效期至</span>
              <span className="value" style={{
                color: detailDrug.is_expired ? 'var(--danger)' :
                  detailDrug.is_expiring_soon ? 'var(--warning)' : 'var(--text)'
              }}>
                {detailDrug.expiry_date || '-'}
                {detailDrug.is_expired ? ' (已过期)' : detailDrug.is_expiring_soon ? ' (即将过期)' : ''}
              </span>
            </div>
            {detailDrug.contraindications && detailDrug.contraindications.length > 0 && (
              <div className="info-row">
                <span className="label">禁忌</span>
                <span className="value" style={{ color: 'var(--danger)' }}>
                  {detailDrug.contraindications.join('；')}
                </span>
              </div>
            )}
            {detailDrug.side_effects && (
              <div className="info-row">
                <span className="label">副作用</span>
                <span className="value">{detailDrug.side_effects}</span>
              </div>
            )}
            {detailDrug.instructions && (
              <div className="info-row">
                <span className="label">服用说明</span>
                <span className="value">{detailDrug.instructions}</span>
              </div>
            )}

            {/* Owner assignment */}
            <div className="info-row">
              <span className="label">使用者</span>
              <span className="value" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {detailDrug.owner_name || '未指定'}
                <button
                  onClick={() => setAssigningOwner(!assigningOwner)}
                  style={{
                    background: 'var(--primary-light)', border: 'none', borderRadius: 6,
                    padding: '3px 10px', fontSize: 12, color: 'var(--primary)',
                    cursor: 'pointer', fontWeight: 600,
                  }}
                >
                  {assigningOwner ? '取消' : '更改'}
                </button>
              </span>
            </div>

            {assigningOwner && (
              <div style={{ padding: '10px 0', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {family.map(m => (
                  <button
                    key={m.id}
                    className={`chip ${detailDrug.owner_id === m.id ? 'selected' : ''}`}
                    onClick={() => handleAssignOwner(detailDrug.id, m.id)}
                  >{m.avatar} {m.name}</button>
                ))}
                <button
                  className="chip"
                  onClick={() => handleAssignOwner(detailDrug.id, null)}
                  style={{ color: 'var(--text-light)' }}
                >清除分配</button>
              </div>
            )}

            <div className="info-row">
              <span className="label">数量</span>
              <span className="value">{detailDrug.quantity} 盒</span>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button
                className="btn-secondary"
                style={{ flex: 1 }}
                onClick={() => openEditDrug(detailDrug)}
              >
                编辑药品
              </button>
              <button
                className="btn-danger"
                style={{ flex: 1 }}
                onClick={() => handleDelete(detailDrug.id, detailDrug.name)}
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Family member add/edit modal */}
      {showFamilyModal && (
        <div className="modal-overlay" onClick={() => setShowFamilyModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2>{editingMember ? '编辑家庭成员' : '添加家庭成员'}</h2>
              <button className="modal-close" onClick={() => setShowFamilyModal(false)}>✕</button>
            </div>

            {/* Avatar */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>选择头像</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {AVATAR_OPTIONS.map(av => (
                  <button
                    key={av}
                    onClick={() => setMemberForm(prev => ({ ...prev, avatar: av }))}
                    style={{
                      width: 44, height: 44, borderRadius: 12, fontSize: 22,
                      border: memberForm.avatar === av ? '2px solid var(--primary)' : '2px solid var(--border)',
                      background: memberForm.avatar === av ? 'var(--primary-light)' : 'var(--white)',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >{av}</button>
                ))}
              </div>
            </div>

            {/* Name */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>姓名 *</label>
              <input
                className="input-box"
                placeholder="请输入姓名"
                value={memberForm.name}
                onChange={e => setMemberForm(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>

            {/* Age */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>年龄</label>
              <input
                className="input-box"
                type="number"
                placeholder="请输入年龄"
                value={memberForm.age}
                onChange={e => setMemberForm(prev => ({ ...prev, age: e.target.value }))}
              />
            </div>

            {/* Relation */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>关系</label>
              <input
                className="input-box"
                placeholder="如：本人、父亲、母亲、孩子"
                value={memberForm.relation}
                onChange={e => setMemberForm(prev => ({ ...prev, relation: e.target.value }))}
              />
            </div>

            {/* Health tags */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>健康标签</label>
              <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                <input
                  className="input-box"
                  placeholder="如：高血压、糖尿病、过敏体质"
                  value={healthTagInput}
                  onChange={e => setHealthTagInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())}
                  style={{ flex: 1 }}
                />
                <button
                  onClick={addTag}
                  style={{
                    background: 'var(--primary)', color: 'white', border: 'none',
                    borderRadius: 12, padding: '0 16px', cursor: 'pointer', fontWeight: 600, fontSize: 13,
                  }}
                >添加</button>
              </div>
              <div className="chip-group">
                {memberForm.health_tags.map(tag => (
                  <span key={tag} className="chip selected" style={{ paddingRight: 10 }}>
                    {tag}
                    <span
                      onClick={() => removeTag(tag)}
                      style={{ marginLeft: 6, cursor: 'pointer', opacity: 0.7 }}
                    >✕</span>
                  </span>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn-primary" onClick={handleSaveMember} style={{ flex: 1 }}>
                {editingMember ? '保存修改' : '添加成员'}
              </button>
              {editingMember && (
                <button
                  className="btn-danger"
                  onClick={() => { setShowFamilyModal(false); handleDeleteMember(editingMember); }}
                >删除</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Drug form modal (manual add/edit) */}
      {showDrugForm && (
        <div className="modal-overlay" onClick={() => setShowDrugForm(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2>{editingDrug ? '编辑药品' : '手动添加药品'}</h2>
              <button className="modal-close" onClick={() => setShowDrugForm(false)}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {/* Name */}
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>药品名称 *</label>
                <input className="input-box" placeholder="如：布洛芬缓释胶囊"
                  value={drugForm.name} onChange={e => setDrugForm(p => ({ ...p, name: e.target.value }))} />
              </div>

              {/* Category */}
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>分类</label>
                <select className="input-box" value={drugForm.category}
                  onChange={e => setDrugForm(p => ({ ...p, category: e.target.value }))}>
                  <option value="">请选择</option>
                  {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              {/* Quantity */}
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>数量</label>
                <input className="input-box" type="number" min="1"
                  value={drugForm.quantity} onChange={e => setDrugForm(p => ({ ...p, quantity: parseInt(e.target.value) || 1 }))} />
              </div>

              {/* Specification */}
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>规格</label>
                <input className="input-box" placeholder="如：0.25g*24片"
                  value={drugForm.specification} onChange={e => setDrugForm(p => ({ ...p, specification: e.target.value }))} />
              </div>

              {/* Owner */}
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>使用者</label>
                <select className="input-box" value={drugForm.owner_id || ''}
                  onChange={e => setDrugForm(p => ({ ...p, owner_id: e.target.value ? parseInt(e.target.value) : null }))}>
                  <option value="">未指定</option>
                  {family.map(m => <option key={m.id} value={m.id}>{m.avatar} {m.name}</option>)}
                </select>
              </div>

              {/* Production date */}
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>生产日期</label>
                <input className="input-box" type="date"
                  value={drugForm.production_date} onChange={e => setDrugForm(p => ({ ...p, production_date: e.target.value }))} />
              </div>

              {/* Expiry date */}
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>有效期至</label>
                <input className="input-box" type="date"
                  value={drugForm.expiry_date} onChange={e => setDrugForm(p => ({ ...p, expiry_date: e.target.value }))} />
              </div>

              {/* Dosage */}
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>用法用量</label>
                <input className="input-box" placeholder="如：口服，一次1-2片，一日3次"
                  value={drugForm.dosage} onChange={e => setDrugForm(p => ({ ...p, dosage: e.target.value }))} />
              </div>

              {/* Instructions */}
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>服用说明</label>
                <textarea className="input-box" rows={2} placeholder="如：饭后服用，多饮水"
                  value={drugForm.instructions} onChange={e => setDrugForm(p => ({ ...p, instructions: e.target.value }))} />
              </div>

              {/* Contraindications */}
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>禁忌症</label>
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <input className="input-box" placeholder="如：孕妇禁用" value={contraInput}
                    onChange={e => setContraInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addContra())}
                    style={{ flex: 1 }} />
                  <button onClick={addContra} style={{
                    background: 'var(--primary)', color: 'white', border: 'none',
                    borderRadius: 12, padding: '0 14px', cursor: 'pointer', fontWeight: 600, fontSize: 13,
                  }}>添加</button>
                </div>
                <div className="chip-group">
                  {drugForm.contraindications.map(c => (
                    <span key={c} className="chip selected" style={{ paddingRight: 10 }}>
                      {c}<span onClick={() => removeContra(c)} style={{ marginLeft: 6, cursor: 'pointer', opacity: 0.7 }}>✕</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Side effects */}
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>副作用</label>
                <input className="input-box" placeholder="如：可能引起胃部不适"
                  value={drugForm.side_effects} onChange={e => setDrugForm(p => ({ ...p, side_effects: e.target.value }))} />
              </div>
            </div>

            <button className="btn-primary" onClick={handleSaveDrug} style={{ marginTop: 20 }}>
              {editingDrug ? '保存修改' : '添加药品'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
