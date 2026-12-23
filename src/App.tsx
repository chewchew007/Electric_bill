import { useEffect, useState } from 'react'
import { BarChart3, Download, History as HistoryIcon, House, Smartphone, Trash2, Zap } from 'lucide-react'
import { BillForm } from './BillForm'
import { Comparison, type ComparisonMetric } from './Comparison'
import { Dashboard } from './Dashboard'
import { History } from './History'
import { Modal } from './Modal'
import { demoStorageKey, exportBills, formatNumber, loadBills, monthName, sortBills, storageKey, type Bill } from './bills'

type InstallPrompt = Event & {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const pages = {
  overview: { label: 'ภาพรวม', title: 'ภาพรวมค่าไฟ', description: 'บันทึกและติดตามค่าไฟของบ้านในแต่ละเดือน', icon: House },
  compare: { label: 'เปรียบเทียบ', title: 'เปรียบเทียบค่าไฟ', description: 'ดูยอดค่าไฟของเดือนและปีที่คุณเลือก', icon: BarChart3 },
  history: { label: 'ประวัติ', title: 'ประวัติค่าไฟ', description: 'ดู แก้ไข หรือลบรายการค่าไฟที่เคยบันทึก', icon: HistoryIcon },
}

function activePage(): keyof typeof pages {
  if (window.location.hash === '#compare') return 'compare'
  if (window.location.hash === '#history') return 'history'
  return 'overview'
}

export default function App() {
  const [demo] = useState(() => new URLSearchParams(window.location.search).get('demo') === '1')
  const billStorageKey = demo ? demoStorageKey : storageKey
  const [initial] = useState(() => loadBills(billStorageKey))
  const [bills, setBills] = useState(initial.bills)
  const [referenceYear] = useState(() => new Date().getFullYear())
  const [dashboardYear, setDashboardYear] = useState<number | null>(null)
  const [historyYear, setHistoryYear] = useState('')
  const [comparison, setComparison] = useState<string[] | null>(null)
  const [comparisonMetric, setComparisonMetric] = useState<ComparisonMetric>('amount')
  const [page, setPage] = useState(activePage)
  const [form, setForm] = useState<{ bill?: Bill } | null>(null)
  const [deletion, setDeletion] = useState<{ bill: Bill; error?: string; changed?: boolean } | null>(null)
  const [notification, setNotification] = useState('')
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null)
  const [installHelp, setInstallHelp] = useState(false)
  const [installed, setInstalled] = useState(() =>
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true))

  useEffect(() => {
    function navigate() {
      setPage(activePage())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => {
    document.title = `${pages[page].title} · ค่าไฟบ้าน`
  }, [page])

  useEffect(() => {
    function ready(event: Event) {
      event.preventDefault()
      setInstallPrompt(event as InstallPrompt)
    }
    function complete() {
      setInstalled(true)
      setInstallPrompt(null)
    }
    window.addEventListener('beforeinstallprompt', ready)
    window.addEventListener('appinstalled', complete)
    return () => {
      window.removeEventListener('beforeinstallprompt', ready)
      window.removeEventListener('appinstalled', complete)
    }
  }, [])

  useEffect(() => {
    if (!notification) return
    const timeout = window.setTimeout(() => setNotification(''), 4500)
    return () => window.clearTimeout(timeout)
  }, [notification])

  const years = [...new Set(bills.map((bill) => Number(bill.id.slice(0, 4))))]
  if (years.length === 0) years.push(referenceYear)

  function saveBill(bill: Bill) {
    const stored = loadBills(billStorageKey)
    if (stored.warning) throw new Error(stored.warning)
    const next = sortBills([...stored.bills.filter((entry) => entry.id !== bill.id), bill])
    localStorage.setItem(billStorageKey, JSON.stringify(next))
    setBills(next)
    if (page === 'overview') setDashboardYear(Number(bill.id.slice(0, 4)))
    setForm(null)
    setNotification(`บันทึกค่าไฟเดือน${monthName(bill.id)}แล้ว`)
  }

  function deleteBill() {
    if (!deletion) return
    const { bill } = deletion
    try {
      const stored = loadBills(billStorageKey)
      if (stored.warning) throw new Error(stored.warning)
      const current = stored.bills.find((entry) => entry.id === bill.id)
      if (current && (current.amount !== bill.amount || current.units !== bill.units || current.note !== bill.note)) {
        setBills(stored.bills)
        setDeletion({ bill, changed: true, error: 'รายการนี้มีการแก้ไขแล้ว กรุณาปิดหน้าต่างและตรวจสอบรายการอีกครั้ง' })
        return
      }
      const next = stored.bills.filter((entry) => entry.id !== bill.id)
      if (current) localStorage.setItem(billStorageKey, JSON.stringify(next))
      setBills(next)
      setDeletion(null)
      setNotification(`ลบค่าไฟเดือน${monthName(bill.id)}แล้ว`)
    } catch {
      setDeletion({ bill, error: 'ลบรายการไม่สำเร็จ กรุณาลองอีกครั้ง' })
    }
  }

  async function install() {
    if (installPrompt) {
      const prompt = installPrompt
      setInstallPrompt(null)
      try {
        const result = await prompt.prompt()
        if (result.outcome === 'accepted') setInstalled(true)
      } catch {
        setInstallHelp(true)
      }
    } else {
      setInstallHelp(true)
    }
  }

  return (
    <>
      <header className="site-header">
        <div className="shell header-inner">
          <a className="brand" href="#overview">
            <span className="brand-mark"><Zap size={23} fill="currentColor" strokeWidth={1.7} /></span>
            <span>ค่าไฟบ้าน</span>
          </a>
          <nav className="page-nav" aria-label="เมนูหลัก">
            {Object.entries(pages).map(([key, { label, icon: Icon }]) => (
              <a key={key} href={`#${key}`} aria-current={key === page ? 'page' : undefined}>
                <Icon size={18} aria-hidden="true" /> {label}
              </a>
            ))}
          </nav>
          {!installed && (
            <button className="button install-button" type="button" onClick={install}>
              <Smartphone size={19} /> <span>ติดตั้งแอป</span>
            </button>
          )}
        </div>
      </header>

      <main className="shell main">
        <div className="page-heading">
          <div>
            <h1>{pages[page].title}</h1>
            <p>{pages[page].description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {demo && <span className="demo"><span /> ข้อมูลตัวอย่าง</span>}
            <a className="button secondary" href={demo ? window.location.pathname : '?demo=1'}>
              {demo ? 'กลับไปข้อมูลของบ้าน' : 'ลองข้อมูลตัวอย่าง'}
            </a>
          </div>
        </div>

        {initial.warning && <p className="error mb-4" role="alert">{initial.warning}</p>}

        {page === 'overview' && <Dashboard bills={bills} years={years}
          year={dashboardYear !== null && years.includes(dashboardYear) ? dashboardYear : years[0]}
          onYearChange={setDashboardYear} onAdd={() => setForm({})} canAdd={!initial.warning} />}
        {page === 'compare' && <Comparison bills={bills} years={years} selection={comparison} onChange={setComparison}
          metric={comparisonMetric} onMetricChange={setComparisonMetric} />}
        {page === 'history' && <History bills={bills} years={years} year={historyYear} onYearChange={setHistoryYear}
          onEdit={(bill) => setForm({ bill })} onDelete={(bill) => setDeletion({ bill })} />}

        <footer className="footer">
          <p>{demo ? 'ข้อมูลตัวอย่างเก็บแยกจากรายการของบ้าน' : 'รายการของบ้านเก็บในเบราว์เซอร์นี้'}</p>
          <button className="button export-button" type="button" onClick={() => exportBills(bills, demo)}>
            <Download size={19} /> ส่งออกข้อมูลสำรอง
          </button>
        </footer>
      </main>

      {form && <BillForm bill={form.bill} bills={bills} onClose={() => setForm(null)} onSave={saveBill} />}
      {deletion && (
        <Modal title="ลบรายการค่าไฟ" onClose={() => setDeletion(null)}>
          <div className="delete-confirmation">
            <p>
              ลบค่าไฟเดือน<strong>{monthName(deletion.bill.id)}</strong>
              {deletion.bill.amount !== undefined && <> ยอด <strong>{formatNumber(deletion.bill.amount)} บาท</strong></>}
              {deletion.bill.amount === undefined && deletion.bill.units !== undefined &&
                <> ใช้ไฟ <strong>{formatNumber(deletion.bill.units)} หน่วย</strong></>}
              {' '}หรือไม่?
            </p>
            <p>เมื่อลบแล้ว รายการนี้จะหายจากประวัติและยอดสรุป</p>
            {deletion.error && <p role="alert" className="error">{deletion.error}</p>}
            <div className="modal-actions">
              <button className="button secondary" type="button" onClick={() => setDeletion(null)}>ยกเลิก</button>
              <button className="button danger" type="button" disabled={deletion.changed} onClick={deleteBill}>
                <Trash2 size={18} /> ยืนยันลบ
              </button>
            </div>
          </div>
        </Modal>
      )}
      {installHelp && (
        <Modal title="เพิ่มแอปลงหน้าจอหลัก" onClose={() => setInstallHelp(false)}>
          <div className="install-help">
            <p><strong>iPhone / iPad</strong> เปิดเว็บนี้ใน Safari กดปุ่มแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”</p>
            <p><strong>Android</strong> เปิดเว็บนี้ใน Chrome กดเมนู ⋮ แล้วเลือก “ติดตั้งแอป” หรือ “เพิ่มลงในหน้าจอหลัก”</p>
            <button className="button primary" type="button" onClick={() => setInstallHelp(false)}>เข้าใจแล้ว</button>
          </div>
        </Modal>
      )}
      <div role="status" className={notification ? 'toast' : 'sr-only'}>{notification}</div>
    </>
  )
}
