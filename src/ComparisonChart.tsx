import {
  BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip,
  type ChartOptions,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { formatNumber, monthName } from './bills'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

const font = { family: 'Noto Sans Thai Variable, Tahoma, sans-serif', size: 13 }
const options: ChartOptions<'bar'> = {
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  scales: {
    x: {
      beginAtZero: true,
      suggestedMax: 1,
      border: { display: false, dash: [4, 4] },
      grid: { color: '#e9eaf2', drawTicks: false },
      ticks: {
        maxTicksLimit: 6,
        padding: 10,
        color: '#606479',
        callback: (value) => formatNumber(Number(value)),
        font,
      },
    },
    y: {
      grid: { display: false },
      border: { display: false },
      ticks: { color: '#454960', font, autoSkip: false },
    },
  },
  plugins: {
    tooltip: {
      callbacks: { label: ({ parsed, dataset }) => parsed.x === null ? '' : `${formatNumber(parsed.x)} ${dataset.label}` },
    },
  },
}

export function ComparisonChart({ entries, title, unit }: {
  entries: { id: string; value: number | null }[]
  title: string
  unit: string
}) {
  return (
    <>
      <div className="chart-meta"><span>{title} ({unit})</span></div>
      <div className="chart" style={{ height: Math.max(270, entries.length * 62 + 45) }}>
        <Bar
          aria-label={`กราฟเปรียบเทียบ${title} (${unit}) ดูยอดและส่วนต่างได้ในรายการด้านล่าง`}
          role="img"
          options={options}
          data={{
            labels: entries.map(({ id }) => monthName(id, true)),
            datasets: [{
              label: unit,
              data: entries.map(({ value }) => value),
              backgroundColor: entries.map((_, index) => index === 0 ? '#5145cc' : '#a29aef'),
              borderRadius: 7,
              borderSkipped: false,
              maxBarThickness: 45,
            }],
          }}
        />
      </div>
    </>
  )
}
