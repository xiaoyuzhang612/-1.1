import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyzeInstruction, getDrugs, updateDrug } from '../api';

export default function InstructionPage() {
  const navigate = useNavigate();
  const fileRef = useRef();
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [existingDrugs, setExistingDrugs] = useState([]);
  const [showMergeList, setShowMergeList] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setResult(null);
  }

  async function handleAnalyze() {
    if (!image) return;
    setLoading(true);
    try {
      const res = await analyzeInstruction(image);
      setResult(res.data.result);
    } catch (e) {
      const msg = e.response?.data?.error || '分析失败，请检查网络或API配置';
      setResult(msg);
    }
    setLoading(false);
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
      const updates = { instructions: result };
      await updateDrug(targetDrug.id, updates);
      alert(`已将解读结果补充到「${targetDrug.name}」的服用说明中`);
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
        <h1>📄 说明书解读</h1>
        <p>上传药品说明书照片，AI帮你提炼核心用药信息</p>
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
                <div className="upload-icon">📋</div>
                <p style={{ fontWeight: 600 }}>点击{isCamera ? '拍照' : '选择图片'}上传说明书</p>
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
            onClick={handleAnalyze}
            style={{ marginTop: 12 }}
          >
            {loading ? 'AI分析中...' : '📋 解读说明书'}
          </button>
        </div>

        {/* Right: Result */}
        <div className="scan-result-panel">
          {loading && (
            <div className="loading-container">
              <div className="loading-dots"><span></span><span></span><span></span></div>
              <p style={{ marginTop: 12 }}>AI正在解读说明书...</p>
            </div>
          )}

          {result && !loading && (
            <div>
              <div className="ai-result">
                <h3>🧠 AI解读结果</h3>
                <div className="result-content">{result}</div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn-secondary" onClick={handleShowMerge} disabled={saving} style={{ flex: 1 }}>
                  补充到已有药品
                </button>
              </div>
            </div>
          )}

          {!result && !loading && (
            <div className="empty-state">
              <div className="empty-icon">📖</div>
              <p>上传说明书后，AI将在此解读核心用药信息</p>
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
              AI解读结果将写入所选药品的「服用说明」字段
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
