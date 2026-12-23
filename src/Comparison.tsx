import { ArrowDownRight, ArrowUpRight, BarChart3, ChevronDown, Minus, Plus, X } from 'lucide-react'
import { ComparisonChart } from './ComparisonChart'
import { formatNumber, monthId, monthName, months, type Bill } from './bills'

export type ComparisonMetric = 'amount' | 'units'

const metrics = {
  amount: { label: 'เทียบราคา', title: 'ค่าไฟ', unit: 'บาท', missing: 'ไม่มียอดค่าไฟ' },
  units: { label: 'เทียบหน่วยไฟ', title: 'การใช้ไฟ', unit: 'หน่วย', missing: 'ไม่มีข้อมูลหน่วยไฟ' },
} as const

function nextComparison(bills: Bill[], ids: string[]) {
  return bills.find(({ id }) => !ids.includes(id) && id.slice(5) === ids[0]?.slice(5)) ??
    bills.find(({ id }) => !ids.includes(id))
}

export function Comparison({ bills, years, selection, onChange, metric, onMetricChange }: {
  bills: Bill[]
  years: number[]
  selection: string[] | null
  onChange: (ids: string[]) => void
  metric: ComparisonMetric
  onMetricChange: (metric: ComparisonMetric) => void
}) {
  const defaults = bills[0] ? [bills[0].id] : []
  const second = nextComparison(bills, defaults)
  if (second && second.id.slice(5) === defaults[0]?.slice(5)) defaults.push(second.id)

  const ids = selection ?? defaults
  const periodYears = [...new Set([...years, ...ids.map((id) => Number(id.slice(0, 4)))])].sort((a, b) => b - a)
  const { title, unit, missing } = metrics[metric]
  const entries = ids.map((id) => ({ id, value: bills.find((bill) => bill.id === id)?.[metric] ?? null }))
  const baseline = entries[0]?.value ?? null
  const next = nextComparison(bills, ids)

  function changePeriod(index: number, id: string) {
    onChange(ids.map((current, position) => position === index ? id : current))
  }

  return (
    <section className="panel comparison" aria-labelledby="comparison-heading">
      <div className="comparison-heading">
        <div className="section-heading">
          <span className="section-icon"><BarChart3 size={22} /></span>
          <div>
            <h2 id="comparison-heading">ช่วงเวลาที่เปรียบเทียบ</h2>
            <p>{ids.length === 1
              ? 'ดูยอดของเดือนที่เลือก แล้วเพิ่มเดือนอื่นเพื่อเปรียบเทียบได้เมื่อมีข้อมูล'
              : 'เลือกเดือนและปีของแต่ละรายการ แล้วดูส่วนต่างจากรายการอ้างอิง'}</p>
          </div>
        </div>
        {next && (
          <button className="button secondary" type="button" onClick={() => onChange([...ids, next.id])}>
            <Plus size={20} /> เพิ่มรายการเปรียบเทียบ
          </button>
        )}
      </div>

      {ids.length === 0 ? (
        <p className="empty-history">เพิ่มรายการค่าไฟในหน้า <a className="inline-link" href="#overview">ภาพรวม</a> เพื่อเริ่มเปรียบเทียบ</p>
      ) : (
        <>
          <div className="periods">
            {ids.map((id, index) => {
              const [year, month] = id.split('-').map(Number)
              const label = index === 0 ? 'รายการอ้างอิง' : `รายการเปรียบเทียบ ${index}`
              return (
                <fieldset key={index} className="period">
                  <legend>{label}</legend>
                  <div className="period-controls">
                    <label className="select-wrap">
                      <span className="sr-only">เดือนของ{label}</span>
                      <select value={month} onChange={(event) => changePeriod(index, monthId(year, Number(event.target.value)))}>
                        {months.map((name, position) => {
                          const option = monthId(year, position + 1)
                          return <option key={name} value={position + 1} disabled={option !== id && ids.includes(option)}>{name}</option>
                        })}
                      </select>
                      <ChevronDown size={16} aria-hidden="true" />
                    </label>
                    <label className="select-wrap">
                      <span className="sr-only">ปีของ{label}</span>
                      <select value={year} onChange={(event) => changePeriod(index, monthId(Number(event.target.value), month))}>
                        {periodYears.map((item) => {
                          const option = monthId(item, month)
                          return <option key={item} value={item} disabled={option !== id && ids.includes(option)}>พ.ศ. {item + 543}</option>
                        })}
                      </select>
                      <ChevronDown size={16} aria-hidden="true" />
                    </label>
                    {index > 0 && (
                      <button className="icon-button edit-button" type="button" aria-label={`เอา${label}ออก`}
                        onClick={() => onChange(ids.filter((item) => item !== id))}><X size={19} /></button>
                    )}
                  </div>
                </fieldset>
              )
            })}
          </div>

          <div className="metric-options" role="group" aria-label="ประเภทกราฟ">
            {(['amount', 'units'] as const).map((option) => (
              <button key={option} className="button metric-button" type="button" aria-pressed={metric === option}
                onClick={() => onMetricChange(option)}>{metrics[option].label}</button>
            ))}
          </div>

          {entries.some(({ value }) => value !== null)
            ? <ComparisonChart entries={entries} title={title} unit={unit} />
            : <p className="chart-empty">{missing}ในช่วงเวลาที่เลือก</p>}

          <ul className="comparison-results" aria-live="polite">
            {entries.map(({ id, value }, index) => {
              const difference = value === null || baseline === null
                ? null
                : (Math.round(value * 100) - Math.round(baseline * 100)) / 100
              const Trend = difference === null || difference === 0 ? Minus : difference < 0 ? ArrowDownRight : ArrowUpRight
              return (
                <li key={id}>
                  <div>
                    <h3>{monthName(id)}</h3>
                    <p>{value === null ? missing : `${formatNumber(value)} ${unit}`}</p>
                  </div>
                  {index === 0 ? <span className="reference-label">รายการอ้างอิง</span> : (
                    <span className={`difference ${difference !== null && difference < 0 ? 'difference-down' : ''}`}>
                      <Trend size={18} />
                      {difference === null ? 'ข้อมูลเปรียบเทียบไม่ครบ'
                        : difference === 0 ? 'เท่ากับรายการอ้างอิง'
                          : `${difference > 0 ? 'สูงกว่า' : 'ต่ำกว่า'} ${formatNumber(Math.abs(difference))} ${unit}`}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
