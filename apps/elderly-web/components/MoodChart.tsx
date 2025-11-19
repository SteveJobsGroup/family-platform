'use client'

interface MoodData {
  date: string;
  score: number;
}
interface MoodChartProps {
  data: MoodData[];
}

const moodMap: Record<number, { emoji: string; label: string; color: string }> = {
  5: { emoji: '😄', label: '非常開心', color: '#10b981' }, 4: { emoji: '😊', label: '開心', color: '#84cc16' },
  3: { emoji: '😐', label: '還好', color: '#eab308' }, 2: { emoji: '😔', label: '有點難過', color: '#f97316' },
  1: { emoji: '😢', label: '很難過', color: '#ef4444' },
};

export default function MoodChart({ data }: MoodChartProps) {
  if (data.length === 0) {
    return <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg"><p>沒有數據</p></div>
  }
  const padding = 40; const width = 800; const height = 300;
  const chartWidth = width - padding * 2; const chartHeight = height - padding * 2;
  const pointWidth = chartWidth / (data.length - 1 || 1);

  return (
    <div className="relative bg-white rounded-lg overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[400px]">
        {[1, 2, 3, 4, 5].map((score) => {
          const y = padding + chartHeight - (score / 5) * chartHeight;
          return (
            <g key={score}>
              <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="#e5e7eb" />
              <text x={padding - 10} y={y + 5} textAnchor="end" fontSize="16" fill="#6b7280">{moodMap[score].emoji}</text>
            </g>
          )
        })}
        <polyline
          points={data.map((d, i) => `${padding + i * pointWidth},${padding + chartHeight - (d.score / 5) * chartHeight}`).join(' ')}
          fill="none" stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"
        />
        {data.map((d, i) => (
          <circle key={i} cx={padding + i * pointWidth} cy={padding + chartHeight - (d.score / 5) * chartHeight} r="8" fill={moodMap[d.score].color} stroke="white" strokeWidth="3" />
        ))}
        {data.map((d, i) => {
          const step = Math.ceil(data.length / 7);
          if (i % step !== 0 && i !== data.length - 1) return null;
          const date = new Date(d.date);
          return <text key={i} x={padding + i * pointWidth} y={height - padding + 20} textAnchor="middle" fontSize="14" fill="#6b7280">{`${date.getMonth() + 1}/${date.getDate()}`}</text>
        })}
      </svg>
      <div className="mt-4 flex flex-wrap gap-4 justify-center text-sm p-4">
        {Object.values(moodMap).map(mood => (
          <div key={mood.label} className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{ backgroundColor: mood.color }} /><span>{mood.emoji} {mood.label}</span></div>
        ))}
      </div>
    </div>
  )
}