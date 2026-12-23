export type Bill = {
  id: string
  amount?: number
  units?: number
  note?: string
}

export const months = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
]

export const shortMonths = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
]

export const storageKey = 'electricbill.bills.v1'
export const demoStorageKey = 'electricbill.demo.v1'
export type ImportResult = { added: number; skipped: number }
const monthIdPattern = /^\d{4}-(0[1-9]|1[0-2])$/
const numberFormat = new Intl.NumberFormat('th-TH', { maximumFractionDigits: 2 })

export function formatNumber(value: number) {
  return numberFormat.format(value)
}

export function monthId(year: number, month: number) {
  return `${year}-${String(month).padStart(2, '0')}`
}

export function monthName(id: string, abbreviated = false) {
  const [year, month] = id.split('-').map(Number)
  return `${(abbreviated ? shortMonths : months)[month - 1]} ${year + 543}`
}

export function isBill(value: unknown): value is Bill {
  if (!value || typeof value !== 'object') return false
  const { id, amount, units, note } = value as Partial<Bill>
  return typeof id === 'string' && monthIdPattern.test(id) &&
    (amount === undefined || (typeof amount === 'number' && amount >= 0 && amount <= 999999999)) &&
    (units === undefined || (typeof units === 'number' && units >= 0 && units <= 999999999)) &&
    (note === undefined || (typeof note === 'string' && note.length <= 500)) &&
    (amount !== undefined || units !== undefined || Boolean(note?.trim()))
}

export function parseBillBackup(text: string): Bill[] {
  let data: unknown
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('ไฟล์นี้อ่านเป็น JSON ไม่ได้')
  }
  const backup = data as { version?: unknown; bills?: unknown } | null
  if (backup?.version !== 1 || !Array.isArray(backup.bills)) {
    throw new Error('เลือกไฟล์ JSON ที่ส่งออกจากแอปค่าไฟบ้าน')
  }
  const records = backup.bills
  if (!records.every(isBill)) {
    throw new Error('ไฟล์มีรายการค่าไฟที่ไม่ถูกต้อง กรุณาตรวจสอบก่อนนำเข้า')
  }
  if (new Set(records.map(({ id }) => id)).size !== records.length) {
    throw new Error('ไฟล์มีเดือนที่ซ้ำกัน กรุณาตรวจสอบก่อนนำเข้า')
  }
  return records.map(({ id, amount, units, note }) => ({ id, amount, units, note }))
}

export function billChanged(before: Bill, after: Bill) {
  return before.amount !== after.amount || before.units !== after.units || before.note !== after.note
}

export function sortBills(bills: Bill[]) {
  return [...bills].sort((a, b) => b.id.localeCompare(a.id))
}

const samples: Bill[] = [
  { id: '2026-04', amount: 1840, units: 312, note: 'เปิดแอร์บ่อยช่วงอากาศร้อน' },
  { id: '2026-03', amount: 1560, units: 268 },
  { id: '2026-02', amount: 1320, units: 232 },
  { id: '2026-01', amount: 1450, units: 251 },
  { id: '2025-04', amount: 1600, units: 275 },
  { id: '2025-03', amount: 1480, units: 256 },
  { id: '2025-02', amount: 1410, units: 244 },
  { id: '2025-01', amount: 1350, units: 236 },
]

export function loadBills(key: typeof storageKey | typeof demoStorageKey): { bills: Bill[]; warning: string } {
  try {
    const saved = localStorage.getItem(key)
    if (saved === null) return { bills: key === demoStorageKey ? samples : [], warning: '' }
    const data: unknown = JSON.parse(saved)
    if (Array.isArray(data) && data.every(isBill) &&
      new Set(data.map((bill) => bill.id)).size === data.length) {
      return { bills: sortBills(data), warning: '' }
    }
  } catch {
    // Keep the original stored data intact if it could not be read.
  }
  return { bills: [], warning: 'เปิดข้อมูลที่บันทึกไว้ไม่ได้ ลองเปิดแอปใหม่ก่อนบันทึก' }
}

export function exportBills(bills: Bill[], demo: boolean) {
  const data = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), bills }, null, 2)
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `electricbill-${demo ? 'demo-' : ''}${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
