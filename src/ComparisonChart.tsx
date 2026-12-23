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
      callbacks: { label: ({ parsed }) => `${formatNumber(parsed.x ?? 0)} บาท` },
    },
  },
}

export function ComparisonChart({ entries }: { entries: { id: string; amount: number | null }[] }) {
  return (
    <>
      <div className="chart-meta"><span>ค่าไฟ (บาท)</span></div>
      <div className="chart" style={{ height: Math.max(270, entries.length * 62 + 45) }}>
        <Bar
          aria-label="กราฟเปรียบเทียบค่าไฟของเดือนและปีที่เลือก ดูยอดและส่วนต่างได้ในรายการด้านล่าง"
          role="img"
          options={options}
          data={{
            labels: entries.map(({ id }) => monthName(id, true)),
            datasets: [{
              label: 'ค่าไฟ',
              data: entries.map(({ amount }) => amount),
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
