import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import api from '../services/api';
import { supabase } from '../supabaseClient';

const CaseContext = createContext();

export const useCases = () => useContext(CaseContext);

export function CaseProvider({ children }) {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);

  const fetchCases = useCallback(async (search = '') => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      const { data } = await api.get('/cases', { params });
      setCases(data);
    } catch (err) {
      console.error('Failed to fetch cases:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await api.get('/cases/stats/overview');
      setStats(data);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  }, []);

  // Supabase Realtime Subscription
  useEffect(() => {
    const channel = supabase
      .channel('public:cases')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cases' }, (payload) => {
        console.log('Realtime case change received:', payload);
        fetchCases();
        fetchStats();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchCases, fetchStats]);

  const createCase = async (caseData) => {
    try {
      const { data } = await api.post('/cases', caseData);
      return { success: true, data };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to create case' };
    }
  };

  const scanDocument = async (file) => {
    const formData = new FormData();
    formData.append('document', file);
    try {
      const { data } = await api.post('/cases/scan-document', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return { success: true, data };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Scan failed' };
    }
  };

  const confirmPriority = async (id) => {
    try {
      await api.patch(`/cases/${id}/confirm`);
      return { success: true };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed' };
    }
  };

  const overridePriority = async (id, score, reason) => {
    try {
      await api.patch(`/cases/${id}/override`, { score, reason });
      return { success: true };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed' };
    }
  };

  const chatWithAI = async (caseId, question, history = []) => {
    try {
      const { data } = await api.post(`/cases/${caseId}/chat`, { question, history });
      return data;
    } catch (err) {
      return { answer: 'Failed to connect to AI. Please try again.', error: true };
    }
  };

  const uploadEvidence = async (caseId, files) => {
    const formData = new FormData();
    files.forEach(f => formData.append('evidence', f));
    try {
      const { data } = await api.post(`/cases/${caseId}/evidence`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return { success: true, data };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Upload failed' };
    }
  };

  return (
    <CaseContext.Provider value={{
      cases, loading, stats,
      fetchCases, fetchStats, createCase, scanDocument,
      confirmPriority, overridePriority, chatWithAI, uploadEvidence
    }}>
      {children}
    </CaseContext.Provider>
  );
}
