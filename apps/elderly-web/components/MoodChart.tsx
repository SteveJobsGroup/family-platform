'use client'

interface MoodData {
  date: string
  score: number
}

interface MoodChartProps {
  data: MoodData[]
  width?: number
  height?: number
}

const moodColors: Record<number, string> = {
  5: '#10b981', // green
  4: '#84cc16', // lime
  3: '#eab308', // yellow
  2: '#f97316', // orange
  1: '#ef4444', // red
}

const moodEmojis: Record<number, string> = {
  5: '😄',
  4: '😊',
  3: '😐',
  2: '😔',
  1: '😢',
}

export default function MoodChart({ data, width = 800, height = 300 }: MoodChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg">
        <p className="text-gray-500">沒有數據可顯示</p>
      </div>
    )
  }

  const maxScore = 5
  const padding = 40
  const chartWidth = width - padding * 2
  const chartHeight = height - padding * 2
  const pointWidth = chartWidth / (data.length - 1 || 1)

  return (
    <div className="relative bg-white rounded-lg p-6 shadow-sm">
      <svg width={width} height={height} className="w-full">
        {/* Grid lines */}
        {[1, 2, 3, 4, 5].map((score) => {
          const y = padding + chartHeight - (score / maxScore) * chartHeight
          return (
            <g key={score}>
              <line
                x1={padding}
                y1={y}
                x2={width - padding}
                y2={y}
                stroke="#e5e7eb"
                strokeWidth="1"
              />
              <text
                x={padding - 10}
                y={y + 5}
                textAnchor="end"
                fontSize="14"
                fill="#6b7280"
              >
                {moodEmojis[score]}
              </text>
            </g>
          )
        })}

        {/* Data line */}
        <polyline
          points={data
            .map((d, i) => {
              const x = padding + i * pointWidth
              const y = padding + chartHeight - (d.score / maxScore) * chartHeight
              return `${x},${y}`
            })
            .join(' ')}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data points */}
        {data.map((d, i) => {
          const x = padding + i * pointWidth
          const y = padding + chartHeight - (d.score / maxScore) * chartHeight
          return (
            <g key={i}>
              <circle
                cx={x}
                cy={y}
                r="6"
                fill={moodColors[d.score]}
                stroke="white"
                strokeWidth="2"
              />
            </g>
          )
        })}

        {/* X-axis labels */}
        {data.map((d, i) => {
          if (i % Math.ceil(data.length / 7) !== 0 && i !== data.length - 1) return null
          const x = padding + i * pointWidth
          const date = new Date(d.date)
          const label = `${date.getMonth() + 1}/${date.getDate()}`
          return (
            <text
              key={i}
              x={x}
              y={height - padding + 20}
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
            >
              {label}
            </text>
          )
        })}
      </svg>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-4 justify-center text-sm">
        {[5, 4, 3, 2, 1].map((score) => (
          <div key={score} className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: moodColors[score] }}
            />
            <span>{moodEmojis[score]}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
