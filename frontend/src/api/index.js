import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  timeout: 60000
});

// 药品
export const getDrugs = (ownerId) => api.get('/drugs', { params: { owner_id: ownerId } });
export const addDrug = (data) => api.post('/drugs', data);
export const updateDrug = (id, data) => api.put(`/drugs/${id}`, data);
export const deleteDrug = (id) => api.delete(`/drugs/${id}`);
export const getExpiringDrugs = () => api.get('/drugs/expiring');

// 家庭成员
export const getFamily = () => api.get('/family');
export const addFamilyMember = (data) => api.post('/family', data);
export const updateFamilyMember = (id, data) => api.put(`/family/${id}`, data);
export const deleteFamilyMember = (id) => api.delete(`/family/${id}`);

// AI: 拍照识药
export const scanDrug = (imageFile) => {
  const formData = new FormData();
  formData.append('image', imageFile);
  return api.post('/drugs/scan', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
};

// AI: 说明书解读
export const analyzeInstruction = (imageFile) => {
  const formData = new FormData();
  formData.append('image', imageFile);
  return api.post('/drugs/instruction', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
};

// AI: 药物冲突
export const checkInteraction = (drugIds) => api.post('/safety/check-interaction', { drug_ids: drugIds });

// AI: 禁忌扫描
export const checkContraindication = (memberId, drugId) =>
  api.post('/safety/check-contraindication', { member_id: memberId, drug_id: drugId });

// AI: 用药咨询
export const consultMedication = (symptoms) => api.post('/safety/consult', { symptoms });

// AI: 语音问答
export const voiceAsk = (question, drugId) => api.post('/voice/ask', { question, drug_id: drugId });

// AI: 智能补货
export const restockSuggestion = () => api.post('/smart/restock');

// AI: 社区置换
export const communitySuggestion = () => api.post('/smart/community');
