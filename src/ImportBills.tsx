import { useState, type FormEvent } from 'react'
import { Upload } from 'lucide-react'
import { formatNumber, parseBillBackup, type Bill } from './bills'
import { Modal } from './Modal'

export function ImportBills({ onClose, onImport }: {
  onClose: () => void
  onImport: (bills: Bill[]) => Promise<void>
}) {
  const [records, setRecords] = useState<Bill[]>([])
  const [busy, setBusy] = useState<'reading' | 'importing' | null>(null)
  const [error, setError] = useState('')

  async function readFile(file: File | undefined) {
    setRecords([])
    setError('')
    if (!file) return
    setBusy('reading')
    try {
      const parsed = parseBillBackup(await file.text())
      if (parsed.length === 0) throw new Error('ไฟล์นี้ไม่มีรายการค่าไฟ')
      setRecords(parsed)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'เปิดไฟล์ไม่สำเร็จ')
    } finally {
      setBusy(null)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || records.length === 0) return
    setBusy('importing')
    setError('')
    try {
      await onImport(records)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'นำเข้าไม่สำเร็จ กรุณาลองอีกครั้ง')
    } finally {
      setBusy(null)
    }
  }

  return (
    <Modal title="นำเข้าข้อมูลสำรอง" onClose={() => { if (!busy) onClose() }}>
      <form className="bill-form" onSubmit={submit}>
        <p>เลือกไฟล์ JSON จากแอปค่าไฟบ้าน ระบบจะเพิ่มเฉพาะเดือนที่ยังไม่มีรายการ</p>
        <label>
          ไฟล์ข้อมูลสำรอง
          <input className="backup-file" type="file" accept=".json,application/json" disabled={!!busy}
            onChange={(event) => void readFile(event.target.files?.[0])} />
        </label>
        {records.length > 0 && <p role="status">พบ {formatNumber(records.length)} รายการในไฟล์</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button className="button secondary" type="button" disabled={!!busy} onClick={onClose}>ยกเลิก</button>
          <button className="button primary" type="submit" disabled={!!busy || records.length === 0}>
            <Upload size={19} /> {busy === 'importing' ? 'กำลังนำเข้า…' : 'นำเข้าข้อมูล'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
