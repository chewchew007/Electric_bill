import { ChevronDown, History as HistoryIcon, Pencil, ReceiptText, Trash2 } from 'lucide-react'
import { formatNumber, monthName, type Bill } from './bills'

export function History({ bills, years, year, onYearChange, onEdit, onDelete }: {
  bills: Bill[]
  years: number[]
  year: string
  onYearChange: (year: string) => void
  onEdit: (bill: Bill) => void
  onDelete: (bill: Bill) => void
}) {
  const entries = year ? bills.filter((bill) => bill.id.slice(0, 4) === year) : bills
  const filterYears = year && !years.includes(Number(year))
    ? [...years, Number(year)].sort((a, b) => b - a)
    : years

  return (
    <section className="panel history" aria-labelledby="entries-heading">
      <div className="section-toolbar">
        <div className="section-heading">
          <span className="section-icon"><HistoryIcon size={22} /></span>
          <div>
            <h2 id="entries-heading">รายการที่บันทึก</h2>
            <p>{formatNumber(entries.length)} รายการ</p>
          </div>
        </div>
        <label className="select-wrap">
          <span className="sr-only">เลือกปีของประวัติค่าไฟ</span>
          <select value={year} onChange={(event) => onYearChange(event.target.value)}>
            <option value="">ทุกปี</option>
            {filterYears.map((item) => <option key={item} value={item}>พ.ศ. {item + 543}</option>)}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </label>
      </div>
      {entries.length > 0 ? (
        <ul className="bill-list">
          {entries.map((bill) => (
            <li key={bill.id}>
              <span className="receipt-icon"><ReceiptText size={19} /></span>
              <div className="bill-detail">
                <h3>{monthName(bill.id)}</h3>
                {bill.units !== undefined && <p>{formatNumber(bill.units)} หน่วย</p>}
                {bill.note && <p className="bill-note">{bill.note}</p>}
              </div>
              <strong className="bill-value">
                {bill.amount === undefined ? <span>ไม่ระบุยอด</span> : <>{formatNumber(bill.amount)} <span>บาท</span></>}
              </strong>
              <div className="bill-actions">
                <button className="icon-button edit-button" type="button"
                  aria-label={`แก้ไขค่าไฟ ${monthName(bill.id)}`} onClick={() => onEdit(bill)}>
                  <Pencil size={17} />
                </button>
                <button className="icon-button delete-button" type="button"
                  aria-label={`ลบค่าไฟ ${monthName(bill.id)}`} onClick={() => onDelete(bill)}>
                  <Trash2 size={18} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="empty-history">รายการที่บันทึกจะแสดงที่นี่</p>}
    </section>
  )
}
