import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { scanDrug, addDrug, getDrugs, updateDrug } from '../api';

export default function ScanPage() {
  const navigate = useNavigate();
  const fileRef = useRef();
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [existingDrugs, setExistingDrugs] = useState([]);
  const [showMergeList, setShowMergeList] = useState(false);

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setResult(null);
  }

  async function handleScan() {
    if (!image) return;
    setLoading(true);
    try {
      const res = await scanDrug(image);
      setResult(res.data);
    } catch (e) {
      const msg = e.response?.data?.error || '请检查网络或API配置';
      setResult({ name: '识别失败', raw_text: msg });
    }
    setLoading(false);
  }

  async function handleSave() {
    if (!result) return;
    setSaving(true);
    try {
      await addDrug({
        name: result.name || '未知药品',
        category: result.category,
        specification: result.specification,
        dosage: result.dosage,
        production_date: result.production_date,
        expiry_date: result.expiry_date,
        contraindications: result.contraindications || [],
        side_effects: result.side_effects,
        instructions: result.instructions,
        quantity: 1,
      });
      alert('药品已录入药箱！');
      navigate('/');
    } catch (e) {
      const msg = e.response?.data?.error || e.message;
      alert('保存失败：' + msg);
    }
    setSaving(false);
  }

  async function handleShowMerge() {
    try {
      const res = await getDrugs();
      setExistingDrugs(res.data);
      setShowMergeList(true);
    } catch (e) {
      alert('获取药品列表失败');
    }
  }

  async function handleMergeInto(targetDrug) {
    if (!result) return;
    setSaving(true);
    try {
      const updates = {};
      const fields = ['name', 'category', 'specification', 'dosage', 'production_date',
        'expiry_date', 'side_effects', 'instructions'];
      fields.forEach(f => {
        if (result[f] && !targetDrug[f]) updates[f] = result[f];
      });
      if (result.contraindications?.length > 0 && (!targetDrug.contraindications || targetDrug.contraindications.length === 0)) {
        updates.contraindications = result.contraindications;
      }
      await updateDrug(targetDrug.id, updates);
      alert(`已将识别结果补充到「${targetDrug.name}」`);
      setShowMergeList(false);
      navigate('/');
    } catch (e) {
      const msg = e.response?.data?.error || e.message;
      alert('补充失败：' + msg);
    }
    setSaving(false);
  }

  const isCamera = /Mobi|Android/i.test(navigator.userAgent);

  return (
    <div className="main-content-inner">
      <div className="page-header">
        <h1>📸 拍照识药</h1>
        <p>拍摄药盒照片，AI自动提取药品名称、有效期和服用方法</p>
      </div>

      <div className="scan-layout">
        {/* Left: Upload */}
        <div className="scan-upload-panel">
          <div className="upload-area" onClick={() => fileRef.current.click()}>
            {preview ? (
              <div>
                <img src={preview} alt="preview" style={{ maxWidth: '100%', maxHeight: 240, borderRadius: 12, objectFit: 'contain' }} />
                <p style={{ marginTop: 10, color: 'var(--primary)', fontWeight: 600 }}>点击重新选择</p>
              </div>
            ) : (
              <div>
                <div className="upload-icon">📷</div>
                <p style={{ fontWeight: 600 }}>点击{isCamera ? '拍照' : '选择图片'}上传药盒照片</p>
                <p className="upload-hint">支持 JPG、PNG 格式</p>
              </div>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture={isCamera ? 'environment' : undefined}
            onChange={handleFile}
            style={{ display: 'none' }}
          />
          <button
            className="btn-primary"
            disabled={!image || loading}
            onClick={handleScan}
            style={{ marginTop: 12 }}
          >
            {loading ? 'AI识别中...' : '🔍 开始识别'}
          </button>
        </div>

        {/* Right: Result */}
        <div className="scan-result-panel">
          {loading && (
            <div className="loading-container">
              <div className="loading-dots"><span></span><span></span><span></span></div>
              <p style={{ marginTop: 12 }}>AI正在分析药盒信息...</p>
            </div>
          )}

          {result && !loading && (
            <div>
              <div className="ai-result">
                <h3>📋 识别结果</h3>
                <div className="info-row">
                  <span className="label">药品名称</span>
                  <span className="value" style={{ fontWeight: 700, fontSize: 15 }}>{result.name}</span>
                </div>
                {result.category && (
                  <div className="info-row">
                    <span className="label">分类</span>
                    <span className="value">{result.category}</span>
                  </div>
                )}
                {result.specification && (
                  <div className="info-row">
                    <span className="label">规格</span>
                    <span className="value">{result.specification}</span>
                  </div>
                )}
                {result.dosage && (
                  <div className="info-row">
                    <span className="label">用法用量</span>
                    <span className="value">{result.dosage}</span>
                  </div>
                )}
                {result.production_date && (
                  <div className="info-row">
                    <span className="label">生产日期</span>
                    <span className="value">{result.production_date}</span>
                  </div>
                )}
                {result.expiry_date && (
                  <div className="info-row">
                    <span className="label">有效期至</span>
                    <span className="value">{result.expiry_date}</span>
                  </div>
                )}
                {result.contraindications && result.contraindications.length > 0 && (
                  <div className="info-row">
                    <span className="label">禁忌</span>
                    <span className="value" style={{ color: 'var(--danger)' }}>
                      {result.contraindications.join('；')}
                    </span>
                  </div>
                )}
                {result.side_effects && (
                  <div className="info-row">
                    <span className="label">副作用</span>
                    <span className="value">{result.side_effects}</span>
                  </div>
                )}
                {result.instructions && (
                  <div className="info-row">
                    <span className="label">服用说明</span>
                    <span className="value">{result.instructions}</span>
                  </div>
                )}
                {result.raw_text && (
                  <div className="result-content">{result.raw_text}</div>
                )}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn-primary" onClick={handleSave} disabled={saving} style={{ flex: 1 }}>
                  {saving ? '保存中...' : '✅ 录入药箱'}
                </button>
                <button className="btn-secondary" onClick={handleShowMerge} disabled={saving} style={{ flex: 1 }}>
                  补充到已有药品
                </button>
              </div>
            </div>
          )}

          {!result && !loading && (
            <div className="empty-state">
              <div className="empty-icon">🔬</div>
              <p>上传药盒照片后，AI将在此显示识别结果</p>
            </div>
          )}
        </div>
      </div>

      {/* Merge into existing drug modal */}
      {showMergeList && (
        <div className="modal-overlay" onClick={() => setShowMergeList(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2>选择要补充的药品</h2>
              <button className="modal-close" onClick={() => setShowMergeList(false)}>✕</button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
              AI识别结果将补充到所选药品的空白字段中
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {existingDrugs.map(d => (
                <button key={d.id} className="chip" style={{ textAlign: 'left', padding: '12px 16px' }}
                  onClick={() => handleMergeInto(d)}>
                  <strong>{d.name}</strong>
                  {d.category && <span style={{ color: 'var(--text-light)', marginLeft: 8 }}>{d.category}</span>}
                </button>
              ))}
            </div>
            {existingDrugs.length === 0 && (
              <p style={{ color: 'var(--text-light)', textAlign: 'center', padding: 20 }}>
                药箱暂无药品，请先录入
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
