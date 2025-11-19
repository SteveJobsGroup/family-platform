'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation' // 引入 useSearchParams
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { ArrowLeft, Heart, Droplet, Thermometer, Scale, Activity, BarChart2 } from 'lucide-react'

interface HealthMetric {
  id: string;
  metricType: string;
  value: number;
  fullValue?: string;
  unit: string;
  recordedAt: string;
  notes?: string;
}
interface Member {
  id: string;
  fullName: string;
  role: string;
}

const getMetricInfo = (type: string) => ({
  'blood_pressure': { label: '血壓', icon: Heart, unit: 'mmHg' },
  'heart_rate': { label: '心跳', icon: Activity, unit: 'bpm' },
  'weight': { label: '體重', icon: Scale, unit: 'kg' },
  'blood_sugar': { label: '血糖', icon: Droplet, unit: 'mg/dL' },
  'temperature': { label: '體溫', icon: Thermometer, unit: '°C' },
}[type] || { label: '其他', icon: BarChart2, unit: '' });

export default function FamilyHealthDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading } = useAuth();
  const [healthMetrics, setHealthMetrics] = useState<HealthMetric[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [isLoadingData, setIsLoadingData] = useState(true);

  const fetchAllData = useCallback(async () => {
    if (!user) return;
    setIsLoadingData(true);
    try {
      const token = localStorage.getItem('auth_token');
      const familyId = user.familyIds?.[0];
      if (!familyId) return;

      const membersRes = await fetch(`http://localhost:3001/api/family/${familyId}/members`, { headers: { Authorization: `Bearer ${token}` } });
      let currentMemberId = selectedMemberId;

      if (membersRes.ok) {
        const data: Member[] = await membersRes.json();
        const elderly = data.filter(m => m.role === 'elderly');
        setMembers(elderly);
        
        const memberIdFromUrl = searchParams.get('memberId');
        if (memberIdFromUrl && elderly.some(m => m.id === memberIdFromUrl)) {
          currentMemberId = memberIdFromUrl;
          setSelectedMemberId(memberIdFromUrl);
        } else if (elderly.length > 0 && !currentMemberId) {
          currentMemberId = elderly[0].id;
          setSelectedMemberId(currentMemberId);
        }
      }
      
      if (!currentMemberId) { setHealthMetrics([]); return; };

      const healthRes = await fetch(`http://localhost:3001/api/health/user/${currentMemberId}?limit=100`, { headers: { Authorization: `Bearer ${token}` } });
      if (healthRes.ok) setHealthMetrics(await healthRes.json());

    } catch (error) {
      console.error('Failed to fetch data', error);
    } finally {
      setIsLoadingData(false);
    }
  }, [user, selectedMemberId, searchParams]);
  
  useEffect(() => {
    if (!isLoading && !user) router.push('/login');
    if (user) fetchAllData();
  }, [user, isLoading, router, fetchAllData]);

  const isAbnormal = (type: string, value: number) => {
    switch (type) {
      case 'blood_pressure': return value > 140 || value < 90;
      case 'heart_rate': return value > 100 || value < 60;
      case 'blood_sugar': return value > 140 || value < 70;
      case 'temperature': return value > 37.5 || value < 36;
      default: return false;
    }
  }

  if (isLoading || isLoadingData) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-xl">載入中...</div></div>
  }
  if (!user) return null;

  const selectedMember = members.find(m => m.id === selectedMemberId);

  return (
    <div className="page-container">
      {/* [排版優化] 標頭在手機上會堆疊，文字不會溢出 */}
      <header className="app-card mb-6">
        <Link href="/members" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4"><ArrowLeft size={20} /> 返回成員列表</Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-grow min-w-0">
            <h1 className="page-title truncate">{selectedMember?.fullName || '成員'}的健康數據</h1>
            <p className="page-subtitle truncate">共 {healthMetrics.length} 筆記錄</p>
          </div>
          {members.length > 0 && (
             <div className="flex-shrink-0 w-full sm:w-auto">
               <label className="block text-sm font-medium mb-1">切換成員：</label>
               <select value={selectedMemberId} onChange={(e) => setSelectedMemberId(e.target.value)} className="app-input">
                 {members.map(m => <option key={m.id} value={m.id}>{m.fullName}</option>)}
               </select>
             </div>
          )}
        </div>
      </header>
      
      {healthMetrics.length === 0 ? (
        <div className="app-card text-center py-12">
          <BarChart2 size={48} className="mx-auto mb-4 text-gray-400" />
          <p className="text-xl">{selectedMember?.fullName || '成員'} 還沒有健康記錄</p>
        </div>
      ) : (
        <div className="space-y-3">
          {healthMetrics.map((metric) => {
            const abnormal = isAbnormal(metric.metricType, metric.value);
            const { icon: Icon, label, unit } = getMetricInfo(metric.metricType);
            return (
              <div key={metric.id} className={`p-4 rounded-xl border-2 ${abnormal ? 'bg-red-50 border-red-300' : 'bg-gray-50 border-gray-200'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Icon size={28} className="text-blue-500 flex-shrink-0" />
                    <div>
                      <span className="font-semibold">{label}</span>
                      <div className="text-xl font-bold">{metric.fullValue || metric.value} <span className="text-sm text-gray-500">{unit}</span></div>
                      {metric.notes && <p className="text-sm text-gray-600 mt-1">{metric.notes}</p>}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-2">
                    {abnormal && <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">異常</span>}
                    <div className="text-xs text-gray-500 mt-1 whitespace-nowrap">{new Date(metric.recordedAt).toLocaleDateString('zh-TW')}</div>
                    <div className="text-xs text-gray-500 whitespace-nowrap">{new Date(metric.recordedAt).toLocaleTimeString('zh-TW', {hour: '2-digit', minute:'2-digit'})}</div>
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