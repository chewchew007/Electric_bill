import { CalendarDays, ChevronDown, House, Plus, ReceiptText, Zap } from 'lucide-react'
import { formatNumber, monthId, monthName, months, type Bill } from './bills'

export function Dashboard({ bills, years, year, onYearChange, onAdd, canAdd }: {
  bills: Bill[]
  years: number[]
  year: number
  onYearChange: (year: number) => void
  onAdd: () => void
  canAdd: boolean
}) {
  const latest = bills[0]
  const yearlyBills = new Map(bills
    .filter((bill) => Number(bill.id.slice(0, 4)) === year)
    .map((bill) => [bill.id, bill]))
  const amounts = [...yearlyBills.values()].flatMap(({ amount }) => amount === undefined ? [] : [amount])
  const total = amounts.reduce((sum, amount) => sum + Math.round(amount * 100), 0) / 100

  return (
    <>
      <div className="dashboard-grid">
        <section className="latest-card" aria-labelledby="latest-heading">
          <div className="latest-content">
            <div className="latest-label"><span><ReceiptText size={19} /></span><h2 id="latest-heading">ค่าไฟล่าสุด</h2></div>
            {latest ? (
              <>
                <p className="latest-month">{monthName(latest.id)}</p>
                {latest.amount === undefined
                  ? <p className="latest-units">ไม่ระบุยอดค่าไฟ</p>
                  : <p className="latest-amount">{formatNumber(latest.amount)} <span>บาท</span></p>}
                {latest.units !== undefined && <p className="latest-units"><Zap size={16} /> ใช้ไฟ {formatNumber(latest.units)} หน่วย</p>}
              </>
            ) : (
              <>
                <p className="latest-month mt-6">ยังไม่มีรายการค่าไฟ</p>
                <p className="latest-units">เริ่มบันทึกจากบิลเดือนนี้ได้เลย</p>
              </>
            )}
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-outer" />
            <div className="orbit orbit-inner" />
            <span className="spark spark-one">✦</span><span className="spark spark-two">✧</span>
            <span className="spark spark-three">✦</span>
            <div className="hero-house"><House size={78} strokeWidth={1.2} /><Zap size={28} fill="currentColor" strokeWidth={1.5} /></div>
          </div>
        </section>

        <section className="panel quick-card" aria-labelledby="quick-heading">
          <span className="section-icon"><CalendarDays size={22} /></span>
          <div>
            <h2 id="quick-heading">บันทึกค่าไฟ</h2>
            <p>เพิ่มยอดค่าไฟหรือหน่วยไฟประจำเดือน</p>
          </div>
          <button className="button primary add-button" type="button" disabled={!canAdd} onClick={onAdd}>
            <Plus size={23} /> เพิ่มรายการ
          </button>
        </section>
      </div>

      <section className="panel monthly-summary" aria-labelledby="monthly-heading">
        <div className="section-toolbar">
          <div className="section-heading">
            <span className="section-icon"><CalendarDays size={22} /></span>
            <div>
              <h2 id="monthly-heading">สรุปค่าไฟรายเดือน</h2>
              <p>บันทึกแล้ว {yearlyBills.size} จาก 12 เดือน</p>
            </div>
          </div>
          <label className="select-wrap">
            <span className="sr-only">ปีของสรุปค่าไฟรายเดือน</span>
            <select value={year} onChange={(event) => onYearChange(Number(event.target.value))}>
              {years.map((item) => <option key={item} value={item}>พ.ศ. {item + 543}</option>)}
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </label>
        </div>
        <div className="year-total">
          <span>ยอดรวมค่าไฟจาก {amounts.length} เดือน</span>
          {amounts.length > 0
            ? <strong>{formatNumber(total)} <span>บาท</span></strong>
            : <span>ยังไม่มียอดค่าไฟ</span>}
        </div>
        <ul className="month-grid">
          {months.map((name, index) => {
            const bill = yearlyBills.get(monthId(year, index + 1))
            return (
              <li key={name}>
                <h3>{name}</h3>
                {bill ? (
                  <>
                    {bill.amount === undefined
                      ? <p className="month-empty">ไม่ระบุยอดค่าไฟ</p>
                      : <p className="month-amount">{formatNumber(bill.amount)} <span>บาท</span></p>}
                    {bill.units !== undefined && <p>{formatNumber(bill.units)} หน่วย</p>}
                  </>
                ) : <p className="month-empty">ยังไม่มีบันทึก</p>}
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
