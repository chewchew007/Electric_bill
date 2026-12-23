import { useState, type FormEvent } from 'react'
import { Save } from 'lucide-react'
import { monthId, monthName, months, type Bill } from './bills'
import { Modal } from './Modal'

export function BillForm({ bill, bills, onClose, onSave }: {
  bill?: Bill
  bills: Bill[]
  onClose: () => void
  onSave: (bill: Bill, previous: Bill | undefined) => Promise<void>
}) {
  const [now] = useState(() => new Date())
  const [year, setYear] = useState(bill ? Number(bill.id.slice(0, 4)) : now.getFullYear())
  const [month, setMonth] = useState(bill ? Number(bill.id.slice(5)) : now.getMonth() + 1)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [startingBills] = useState(bills)
  const id = monthId(year, month)
  const existing = bill ?? startingBills.find((entry) => entry.id === id)
  const currentYears = Array.from({ length: 11 }, (_, index) => now.getFullYear() + 1 - index)
  const years = Array.from(new Set([...currentYears, ...bills.map((entry) => Number(entry.id.slice(0, 4)))]))
    .sort((a, b) => b - a)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const data = new FormData(event.currentTarget)
    const amountValue = String(data.get('amount')).trim()
    const amount = amountValue === '' ? undefined : Number(amountValue)
    const unitsValue = String(data.get('units')).trim()
    const units = unitsValue === '' ? undefined : Number(unitsValue)
    const note = String(data.get('note')).trim()

    if (amount === undefined && units === undefined && !note) {
      setError('กรอกยอดค่าไฟ หน่วยไฟ หรือหมายเหตุอย่างน้อยหนึ่งช่อง')
      return
    }

    setSaving(true)
    setError('')
    try {
      await onSave({ id, amount, units, note: note || undefined }, existing)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={bill ? 'แก้ไขค่าไฟ' : 'บันทึกค่าไฟ'} onClose={() => { if (!saving) onClose() }}>
      <form id="bill-form" onSubmit={submit} className="bill-form">
        {bill ? (
          <p className="edit-month">{monthName(bill.id)}</p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <label>เดือน
              <select value={month} onChange={(event) => setMonth(Number(event.target.value))}>
                {months.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
              </select>
            </label>
            <label>ปี (พ.ศ.)
              <select value={year} onChange={(event) => setYear(Number(event.target.value))}>
                {years.map((value) => <option key={value} value={value}>{value + 543}</option>)}
              </select>
            </label>
          </div>
        )}
        {!bill && existing && <p className="existing-note" role="status">เดือนนี้มีรายการแล้ว การบันทึกจะอัปเดตรายการเดิม</p>}
        <div key={id} className="grid gap-4">
          <label>ค่าไฟ (บาท) <span>(ถ้ามี)</span>
            <input name="amount" type="number" inputMode="decimal" min="0" max="999999999" step="0.01"
              defaultValue={existing?.amount} placeholder="เช่น 1,840" />
          </label>
          <label>หน่วยไฟ <span>(ถ้ามี)</span>
            <input name="units" type="number" inputMode="decimal" min="0" max="999999999" step="0.01"
              defaultValue={existing?.units} placeholder="เช่น 312" />
          </label>
          <label>หมายเหตุ <span>(ถ้ามี)</span>
            <textarea name="note" rows={2} maxLength={500} defaultValue={existing?.note}
              placeholder="เช่น เปิดแอร์บ่อยช่วงอากาศร้อน" />
          </label>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button className="button secondary" type="button" disabled={saving} onClick={onClose}>ยกเลิก</button>
          <button className="button primary" type="submit" disabled={saving}><Save size={19} /> {saving ? 'กำลังบันทึก…' : 'บันทึกค่าไฟ'}</button>
        </div>
      </form>
    </Modal>
  )
}

