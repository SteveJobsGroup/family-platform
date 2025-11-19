'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { LogOut, Sun, Moon, Heart, Calendar, MessageSquare, ArrowRight } from 'lucide-react'

// --- 介面和輔助函數 ---
interface FamilyMemberData {
  id: string;
  fullName: string;
  role: string;
  avatar?: string;
  isCurrentUser?: boolean;
}

function getAvatarForMember(role: string): string {
  switch (role) {
    case 'elderly': return '👵';
    case 'family': return '👨‍👩‍👧‍👦';
    case 'caregiver': return '👩‍⚕️';
    default: return '👤';
  }
}

// --- [核心修正] 替換為完整版的小屋場景組件 ---
const CottageInteriorScene = ({ familyMembers, currentUser }: {
    familyMembers: FamilyMemberData[],
    currentUser: any
}) => {
  const isDay = new Date().getHours() >= 6 && new Date().getHours() < 18;

  const getAvatarPositions = (members: FamilyMemberData[]) => {
    const elderly = members.filter(m => m.role === 'elderly');
    const others = members.filter(m => m.role !== 'elderly');
    const positions: { [key: string]: { top: string; left: string } } = {};

    if (elderly.length > 0) {
      positions[elderly[0].id] = { top: '65%', left: '25%' };
    }
    const otherPositions = [
      { top: '65%', left: '75%' }, { top: '55%', left: '50%' },
      { top: '35%', left: '70%' }, { top: '35%', left: '30%' },
    ];
    others.forEach((member, index) => {
      if (index < otherPositions.length) {
        positions[member.id] = otherPositions[index];
      }
    });
    return positions;
  };

  const avatarPositions = getAvatarPositions(familyMembers);

  return (
    <div className="relative w-full max-w-5xl mx-auto aspect-[16/10]">
      {/* 完整版的 SVG 小屋 */}
      <svg viewBox="0 0 800 500" className="w-full h-full drop-shadow-2xl">
        <defs>
          <linearGradient id="tileGradient1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#F87171" /><stop offset="100%" stopColor="#DC2626" /></linearGradient>
          <linearGradient id="tileGradient2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FBBF24" /><stop offset="100%" stopColor="#D97706" /></linearGradient>
          <linearGradient id="tileGradient3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FB923C" /><stop offset="100%" stopColor="#EA580C" /></linearGradient>
          <linearGradient id="windowShine" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="white" stopOpacity="0.5" /><stop offset="100%" stopColor="white" stopOpacity="0" /></linearGradient>
        </defs>
        <g>
          <path d="M 50 100 L 750 100 L 700 450 L 100 450 Z" fill="#A5694B" />
          <path d="M 100 450 L 700 450 L 780 500 L 20 500 Z" fill="#DEB887" stroke="#BF9A6F" strokeWidth="4" />
          <line x1="20" y1="500" x2="700" y2="450" stroke="#BF9A6F" strokeWidth="3" /><line x1="20" y1="480" x2="720" y2="430" stroke="#BF9A6F" strokeWidth="3" /><line x1="120" y1="500" x2="750" y2="450" stroke="#BF9A6F" strokeWidth="3" />
          <path d="M 50 100 L 100 450 L 20 500 L 20 150 Z" fill="#8B4513" stroke="#5D2E17" strokeWidth="4" /><circle cx="60" cy="200" r="22" fill="#A0522D" stroke="#5D2E17" strokeWidth="4" /><circle cx="60" cy="260" r="22" fill="#A0522D" stroke="#5D2E17" strokeWidth="4" /><circle cx="60" cy="320" r="22" fill="#A0522D" stroke="#5D2E17" strokeWidth="4" />
          <path d="M 750 100 L 700 450 L 780 500 L 780 150 Z" fill="#8B4513" stroke="#5D2E17" strokeWidth="4" /><circle cx="740" cy="200" r="22" fill="#A0522D" stroke="#5D2E17" strokeWidth="4" /><circle cx="740" cy="260" r="22" fill="#A0522D" stroke="#5D2E17" strokeWidth="4" /><circle cx="740" cy="320" r="22" fill="#A0522D" stroke="#5D2E17" strokeWidth="4" />
          <g><rect x="350" y="150" width="100" height="80" rx="10" fill={isDay ? "#87CEEB" : "#000033"} /><rect x="350" y="150" width="100" height="80" rx="10" fill="url(#windowShine)" /><rect x="350" y="150" width="100" height="80" rx="10" fill="none" stroke="#8B4513" strokeWidth="10" /><line x1="400" y1="150" x2="400" y2="230" stroke="#8B4513" strokeWidth="8" /><line x1="350" y1="190" x2="450" y2="190" stroke="#8B4513" strokeWidth="8" /></g>
          <g><path d="M 120 440 L 120 380 C 120 365, 135 365, 135 380 L 285 380 C 285 365, 300 365, 300 380 L 300 440 Z" fill="#F4A460" stroke="#8B4513" strokeWidth="5" /><ellipse cx="210" cy="380" rx="35" ry="20" fill="#F0E68C" stroke="#8B4513" strokeWidth="5" /><ellipse cx="150" cy="380" rx="35" ry="20" fill="#F0E68C" stroke="#8B4513" strokeWidth="5" /></g>
          <g><path d="M 500 440 L 500 380 C 500 365, 515 365, 515 380 L 665 380 C 665 365, 680 365, 680 380 L 680 440 Z" fill="#F4A460" stroke="#8B4513" strokeWidth="5" /><ellipse cx="590" cy="380" rx="35" ry="20" fill="#F0E68C" stroke="#8B4513" strokeWidth="5" /><ellipse cx="530" cy="380" rx="35" ry="20" fill="#F0E68C" stroke="#8B4513" strokeWidth="5" /></g>
          <g><path d="M 20 150 L 400 20 L 780 150 L 750 100 L 400 0 L 50 100 Z" fill="#A0522D" /><path d="M 50 100 L 750 100 L 740 115 L 60 115 Z" fill="black" fillOpacity="0.2" /><path d="M 20 150 L 50 100 L 750 100 L 780 150 Z" fill="#8B4513" stroke="#5D2E17" strokeWidth="4" /><path d="M 80 100 C 120 120, 180 120, 220 100" fill="url(#tileGradient1)" stroke="#6B211E" strokeWidth="4" /><path d="M 200 100 C 240 120, 300 120, 340 100" fill="url(#tileGradient2)" stroke="#78350F" strokeWidth="4" /><path d="M 320 100 C 360 120, 420 120, 460 100" fill="url(#tileGradient3)" stroke="#9A3412" strokeWidth="4" /><path d="M 440 100 C 480 120, 540 120, 580 100" fill="url(#tileGradient1)" stroke="#6B211E" strokeWidth="4" /><path d="M 560 100 C 600 120, 660 120, 700 100" fill="url(#tileGradient2)" stroke="#78350F" strokeWidth="4" /><path d="M 140 75 C 180 95, 240 95, 280 75" fill="url(#tileGradient3)" stroke="#9A3412" strokeWidth="4" /><path d="M 260 75 C 300 95, 360 95, 400 75" fill="url(#tileGradient1)" stroke="#6B211E" strokeWidth="4" /><path d="M 380 75 C 420 95, 480 95, 520 75" fill="url(#tileGradient2)" stroke="#78350F" strokeWidth="4" /><path d="M 500 75 C 540 95, 600 95, 640 75" fill="url(#tileGradient3)" stroke="#9A3412" strokeWidth="4" /><path d="M 220 50 C 260 70, 320 70, 360 50" fill="url(#tileGradient2)" stroke="#78350F" strokeWidth="4" /><path d="M 340 50 C 380 70, 440 70, 480 50" fill="url(#tileGradient1)" stroke="#6B211E" strokeWidth="4" /><path d="M 460 50 C 500 70, 560 70, 600 50" fill="url(#tileGradient3)" stroke="#9A3412" strokeWidth="4" /><path d="M 320 25 C 360 45, 420 45, 460 25" fill="url(#tileGradient2)" stroke="#78350F" strokeWidth="4" /><path d="M 400 5 L 400 25" stroke="#8B4513" strokeWidth="6" /></g>
        </g>
        <g transform="translate(120, 55) rotate(-10)"><path d="M 0 20 C 10 35, 40 35, 50 20 C 40 25, 10 25, 0 20" fill="#A0522D" stroke="#654321" strokeWidth="3" /><path d="M 5 20 C 15 33, 35 33, 45 20" fill="none" stroke="#654321" strokeWidth="2" /><g transform="translate(15, 0)"><path d="M 0 20 C 10 0, 25 0, 35 20 Z" fill="#3B82F6" stroke="#1E40AF" strokeWidth="2" /><circle cx="25" cy="10" r="2" fill="white" /><circle cx="26" cy="10" r="1" fill="black" /><path d="M 30 15 L 38 12 L 30 10 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1" /></g></g>
      </svg>
      {familyMembers.map((member) => {
        const position = avatarPositions[member.id];
        if (!position) return null;
        return (
          <div key={member.id} style={{ ...position, transform: 'translate(-50%, -50%)' }} className="group absolute transition-transform duration-300 ease-out hover:-translate-y-2 cursor-pointer z-20">
            <Link href={member.isCurrentUser ? "/dashboard" : "#"} className="flex flex-col items-center text-center">
              <div
                className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center text-5xl sm:text-6xl mb-2 border-4 border-white shadow-lg transition-all duration-300 group-hover:shadow-xl group-hover:border-yellow-200 ${member.isCurrentUser ? 'bg-purple-200 ring-4 ring-purple-400' : 'bg-blue-200'}`}
                style={{ fontFamily: 'Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, Segoe UI Symbol, sans-serif' }}
              >
                {String(member.avatar || '👤')}
              </div>
              <div className="bg-black/40 text-white px-3 py-1 rounded-full text-sm sm:text-base font-bold shadow-md">{member.fullName}</div>
            </Link>
          </div>
        );
      })}
    </div>
  );
};

// --- 主頁面組件 ---
export default function FamilyCottagePage() {
  const router = useRouter()
  const { user, profile, isLoading, logout } = useAuth()
  const [familyMembers, setFamilyMembers] = useState<FamilyMemberData[]>([])
  const [isDay, setIsDay] = useState(true);
  const [loadingMembers, setLoadingMembers] = useState(true);

  useEffect(() => {
    setIsDay(new Date().getHours() >= 6 && new Date().getHours() < 18);
  }, []);

  useEffect(() => {
    if (!isLoading && !user) router.push('/login')
  }, [user, isLoading, router]);

  const fetchFamilyMembers = useCallback(async () => {
    if (!user || !profile) return;
    setLoadingMembers(true);
    try {
      const token = localStorage.getItem('auth_token');
      const familyId = user.familyIds?.[0];
      if (!familyId) { // 如果沒有家庭，只顯示自己
        setFamilyMembers([{ id: user.id, fullName: `${profile.fullName} (您)`, role: user.role, avatar: profile.avatar || getAvatarForMember(user.role), isCurrentUser: true }]);
        return;
      }
      
      const response = await fetch(`http://localhost:3001/api/family/${familyId}/members`, { headers: { Authorization: `Bearer ${token}` } });
      if (response.ok) {
        const membersData: FamilyMemberData[] = await response.json();
        const processedMembers = membersData.map(member => ({...member, isCurrentUser: member.id === user.id, fullName: member.id === user.id ? `${profile.fullName} (您)` : member.fullName }));
        setFamilyMembers(processedMembers);
      } else { throw new Error('API 請求失敗'); }
    } catch (error) { // 任何錯誤都只顯示自己
      setFamilyMembers([{ id: user.id, fullName: `${profile.fullName} (您)`, role: user.role, avatar: profile.avatar || getAvatarForMember(user.role), isCurrentUser: true }]);
    } finally {
      setLoadingMembers(false);
    }
  }, [user, profile]);

  useEffect(() => {
    if (user && profile) fetchFamilyMembers();
  }, [user, profile, fetchFamilyMembers]);

  if (isLoading || loadingMembers || !profile) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-xl">載入家庭小屋...</div></div>
  }

  const greetingText = new Date().getHours() < 12 ? '早安' : new Date().getHours() < 18 ? '午安' : '晚安';

  return (
    <div className={`min-h-screen w-full overflow-hidden relative flex flex-col items-center justify-center p-4 transition-colors duration-1000 ${isDay ? 'bg-gradient-to-b from-sky-300 to-green-400' : 'bg-gradient-to-b from-indigo-900 to-gray-800'}`}>
      <header className="absolute top-0 left-0 right-0 p-4 sm:p-6 flex justify-between items-center z-30">
        <h1 className={`text-xl sm:text-2xl font-bold p-2 rounded-lg bg-black/20 ${isDay ? 'text-gray-800' : 'text-white'}`}>家庭小屋</h1>
        <div className="flex items-center gap-4">
          <span className={`font-medium ${isDay ? 'text-gray-800' : 'text-white'}`}>{profile.fullName}</span>
          <button onClick={logout} className={`p-2 rounded-lg ${isDay ? 'text-gray-700 hover:bg-white/50' : 'text-gray-200 hover:bg-white/20'}`}><LogOut size={24} /></button>
        </div>
      </header>
      <main className="w-full flex-grow flex flex-col items-center justify-center">
        <div className="text-center mb-4 z-10">
          <h2 className={`text-2xl sm:text-3xl font-bold ${isDay ? 'text-yellow-800' : 'text-yellow-100'}`}>{greetingText}！歡迎回家</h2>
          <p className={`text-lg ${isDay ? 'text-gray-700' : 'text-gray-300'}`}>點擊您的頭像進入儀表板</p>
        </div>
        <CottageInteriorScene familyMembers={familyMembers} currentUser={user} />
      </main>
      <footer className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex justify-center">
        <Link href="/dashboard" className="bg-black/30 text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-6 hover:bg-black/50 transition-colors">
          <div className="flex flex-col items-center text-xs"><MessageSquare /><span>紀錄</span></div>
          <div className="flex flex-col items-center text-xs"><Calendar /><span>提醒</span></div>
          <div className="flex flex-col items-center text-xs"><Heart /><span>健康</span></div>
          <div className="pl-4"><ArrowRight className="w-6 h-6" /></div>
        </Link>
      </footer>
    </div>
  )
}