'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { ArrowLeft, Plus, X, Heart, Droplet, Thermometer, Scale, Activity } from 'lucide-react'

interface HealthMetric {
  id: string;
  metricType: string;
  value: number;
  fullValue?: string;
  unit: string;
  notes?: string;
  recordedAt: string;
}

const getMetricInfo = (type: string) => ({
  'blood_pressure': { label: '血壓', unit: 'mmHg', icon: Heart, placeholder: '例如：120' },
  'heart_rate': { label: '心跳', unit: 'bpm', icon: Activity, placeholder: '例如：72' },
  'weight': { label: '體重', unit: 'kg', icon: Scale, placeholder: '例如：65' },
  'blood_sugar': { label: '血糖', unit: 'mg/dL', icon: Droplet, placeholder: '例如：95' },
  'temperature': { label: '體溫', unit: '°C', icon: Thermometer, placeholder: '例如：36.5' },
}[type] || { label: '其他', unit: '', icon: Activity, placeholder: '輸入測量值' });

export default function HealthPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [healthMetrics, setHealthMetrics] = useState<HealthMetric[]>([])
  const [isLoadingMetrics, setIsLoadingMetrics] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [formState, setFormState] = useState({ metricType: 'blood_pressure', value1: '', value2: '', notes: '' });

  const fetchHealthMetrics = useCallback(async () => {
    if (!user) return;
    setIsLoadingMetrics(true);
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`http://localhost:3001/api/health/user/${user.id}?limit=20`, { headers: { Authorization: `Bearer ${token}` } });
      if (response.ok) setHealthMetrics(await response.json());
    } catch (error) {
      console.error('Failed to fetch health metrics:', error);
    } finally {
      setIsLoadingMetrics(false);
    }
  }, [user]);

  useEffect(() => {
    if (!isLoading && !user) router.push('/login');
    if (user) fetchHealthMetrics();
  }, [user, isLoading, router, fetchHealthMetrics]);

  const handleSave = async () => {
    if (!formState.value1.trim()) { alert('請輸入測量值'); return; }
    setIsSaving(true);
    try {
      const token = localStorage.getItem('auth_token');
      let finalValue = formState.value1;
      if (formState.metricType === 'blood_pressure' && formState.value2) {
        finalValue = `${formState.value1}/${formState.value2}`;
      }
      const response = await fetch('http://localhost:3001/api/health', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ metricType: formState.metricType, value: finalValue, unit: getMetricInfo(formState.metricType).unit, notes: formState.notes || undefined }),
      });
      if (response.ok) {
        setShowAddForm(false);
        setFormState({ metricType: 'blood_pressure', value1: '', value2: '', notes: '' });
        fetchHealthMetrics();
      } else {
        throw new Error("儲存失敗");
      }
    } catch (error) {
      alert('❌ 儲存失敗，請重試');
    } finally {
      setIsSaving(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormState(prev => ({ ...prev, [name]: value }));
  };

  if (isLoading || isLoadingMetrics) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-xl text-gray-600">載入中...</div></div>
  }
  if (!user) return null;

  return (
    <div className="page-container">
      <header className="mb-8">
        <Link href="/" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4 text-lg"><ArrowLeft size={20} /> 返回首頁</Link>
        <h1 className="page-title">健康紀錄</h1>
        <p className="page-subtitle">追蹤您的健康數據，讓家人更放心。</p>
      </header>
      <button onClick={() => setShowAddForm(!showAddForm)} className={`app-button mb-6 ${showAddForm ? 'app-button-ghost' : 'app-button-primary'}`}>{showAddForm ? <X /> : <Plus />}{showAddForm ? '取消新增' : '新增健康數據'}</button>
      {showAddForm && (
        <div className="app-card bg-white mb-6 animate-fadeIn">
          <div className="space-y-4">
            <div>
              <label className="text-lg text-gray-700 mb-2 block font-semibold">測量項目</label>
              <select name="metricType" value={formState.metricType} onChange={handleInputChange} className="app-input">
                <option value="blood_pressure">血壓</option><option value="heart_rate">心跳</option><option value="weight">體重</option><option value="blood_sugar">血糖</option><option value="temperature">體溫</option>
              </select>
            </div>
            <div>
              <label className="text-lg text-gray-700 mb-2 block font-semibold">測量值 ({getMetricInfo(formState.metricType).unit})</label>
              {formState.metricType === 'blood_pressure' ? (
                <div className="flex gap-3">
                  <input name="value1" type="number" placeholder="高壓" value={formState.value1} onChange={handleInputChange} className="app-input flex-1" />
                  <span className="text-2xl self-center">/</span>
                  <input name="value2" type="number" placeholder="低壓" value={formState.value2} onChange={handleInputChange} className="app-input flex-1" />
                </div>
              ) : (
                <input name="value1" type="number" placeholder={getMetricInfo(formState.metricType).placeholder} value={formState.value1} onChange={handleInputChange} className="app-input" />
              )}
            </div>
            <div>
              <label className="text-lg text-gray-700 mb-2 block font-semibold">備註（選填）</label>
              <input name="notes" type="text" placeholder="例如：飯後測量" value={formState.notes} onChange={handleInputChange} className="app-input" />
            </div>
            <div className="flex gap-4 pt-2">
              <button onClick={handleSave} disabled={isSaving} className="app-button flex-1 app-button-secondary disabled:opacity-50">{isSaving ? '儲存中...' : '✓ 儲存'}</button>
              <button onClick={() => setShowAddForm(false)} className="app-button flex-1 app-button-ghost">取消</button>
            </div>
          </div>
        </div>
      )}
      <h2 className="text-xl font-semibold text-gray-800 mb-4">最近測量</h2>
      {healthMetrics.length === 0 ? (
        <div className="app-card bg-white text-center py-12"><Scale size={48} className="mx-auto text-gray-400 mb-4" /><p className="text-xl text-gray-600">還沒有健康記錄</p></div>
      ) : (
        <div className="space-y-4">
          {healthMetrics.map((metric) => {
            const { label, icon: Icon, unit } = getMetricInfo(metric.metricType)
            return (
              <div key={metric.id} className="app-card app-card-hover">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-100 rounded-full flex-shrink-0"><Icon className="text-blue-600" size={28} /></div>
                    <div>
                      <div className="text-lg font-semibold">{label}</div>
                      <div className="text-2xl font-bold text-blue-600">{metric.fullValue || metric.value} <span className="text-base text-gray-500">{unit}</span></div>
                      {metric.notes && <div className="text-base text-gray-600 mt-1 bg-gray-50 p-2 rounded">{metric.notes}</div>}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-base text-gray-500">{new Date(metric.recordedAt).toLocaleDateString('zh-TW')}</div>
                    <div className="text-base text-gray-500">{new Date(metric.recordedAt).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}