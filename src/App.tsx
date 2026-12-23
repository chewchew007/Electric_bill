import { useEffect, useState } from 'react'
import { BarChart3, Copy, Download, History as HistoryIcon, House, Smartphone, Trash2, Upload, Zap } from 'lucide-react'
import { BillForm } from './BillForm'
import { Comparison, type ComparisonMetric } from './Comparison'
import { Dashboard } from './Dashboard'
import { History } from './History'
import { ImportBills } from './ImportBills'
import { Modal } from './Modal'
import { exportBills, formatNumber, monthName, type Bill } from './bills'
import { useBillStore } from './useBillStore'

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
  const store = useBillStore(demo)
  const { bills, cloud, canWrite } = store
  const showBills = cloud.status === 'ready' || cloud.status === 'local'
  const [referenceYear] = useState(() => new Date().getFullYear())
  const [dashboardYear, setDashboardYear] = useState<number | null>(null)
  const [historyYear, setHistoryYear] = useState('')
  const [comparison, setComparison] = useState<string[] | null>(null)
  const [comparisonMetric, setComparisonMetric] = useState<ComparisonMetric>('amount')
  const [page, setPage] = useState(activePage)
  const [form, setForm] = useState<{ bill?: Bill } | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [deletion, setDeletion] = useState<{ bill: Bill; error?: string; changed?: boolean } | null>(null)
  const [deleting, setDeleting] = useState(false)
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

  async function saveBill(bill: Bill, previous: Bill | undefined) {
    let saved: boolean
    try {
      saved = await store.saveBill(bill, previous)
    } catch {
      throw new Error(cloud.status === 'local'
        ? 'บันทึกไม่สำเร็จ กรุณาตรวจสอบพื้นที่จัดเก็บของเบราว์เซอร์'
        : 'บันทึกไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตและสิทธิ์ของอุปกรณ์')
    }
    if (!saved) throw new Error('รายการนี้เปลี่ยนไปแล้ว กรุณาปิดหน้าต่างและเปิดรายการใหม่อีกครั้ง')
    if (page === 'overview') setDashboardYear(Number(bill.id.slice(0, 4)))
    setForm(null)
    setNotification(`บันทึกค่าไฟเดือน${monthName(bill.id)}แล้ว`)
  }

  async function deleteBill() {
    if (!deletion || deleting) return
    const { bill } = deletion
    setDeleting(true)
    try {
      if (!(await store.deleteBill(bill))) {
        setDeletion({ bill, changed: true, error: 'รายการนี้มีการแก้ไขแล้ว กรุณาปิดหน้าต่างและตรวจสอบรายการอีกครั้ง' })
        return
      }
      setDeletion(null)
      setNotification(`ลบค่าไฟเดือน${monthName(bill.id)}แล้ว`)
    } catch {
      setDeletion({ bill, error: 'ลบรายการไม่สำเร็จ กรุณาลองอีกครั้ง' })
    } finally {
      setDeleting(false)
    }
  }

  async function importBills(records: Bill[]) {
    const { added, skipped } = await store.importBills(records)
    setImportOpen(false)
    setNotification(`นำเข้า ${formatNumber(added)} รายการ ข้ามเดือนที่มีอยู่แล้ว ${formatNumber(skipped)} รายการ`)
  }

  async function copyDeviceId() {
    if (!cloud.uid) return
    try {
      await navigator.clipboard.writeText(cloud.uid)
      setNotification('คัดลอกรหัสอุปกรณ์แล้ว')
    } catch {
      setNotification('แตะค้างที่รหัสอุปกรณ์เพื่อคัดลอก')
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

        {store.warning && <p className="error mb-4" role="alert">{store.warning}</p>}
        {!showBills && (
          <section className="panel connection-panel" aria-label="สถานะการเชื่อมต่อ">
            {cloud.status === 'invalid' ? <p role="alert">การตั้งค่า Firebase ยังไม่ครบ กรุณาตรวจสอบการตั้งค่าแล้วเปิดแอปใหม่</p>
              : cloud.status === 'connecting' ? <p role="status">กำลังเชื่อมต่อข้อมูลค่าไฟ…</p>
                : <>
                  <h2>{cloud.status === 'denied' ? 'อุปกรณ์นี้ยังไม่ได้รับอนุญาต' : 'เชื่อมต่อข้อมูลค่าไฟไม่สำเร็จ'}</h2>
                  {cloud.status === 'denied' && cloud.uid
                    ? <p>ส่งรหัสนี้ให้ผู้ดูแลเพื่ออนุญาตอุปกรณ์ <code>{cloud.uid}</code></p>
                    : <p>ตรวจสอบอินเทอร์เน็ต แล้วลองเชื่อมต่อใหม่</p>}
                  <div className="flex flex-wrap gap-2">
                    {cloud.status === 'denied' && cloud.uid && (
                      <button type="button" className="button secondary" onClick={copyDeviceId}>
                        <Copy size={18} /> คัดลอกรหัสอุปกรณ์
                      </button>
                    )}
                    <button type="button" className="button secondary" onClick={store.retry}>ลองเชื่อมต่อใหม่</button>
                  </div>
                </>}
          </section>
        )}

        {showBills && page === 'overview' && <Dashboard bills={bills} years={years}
          year={dashboardYear !== null && years.includes(dashboardYear) ? dashboardYear : years[0]}
          onYearChange={setDashboardYear} onAdd={() => setForm({})} canAdd={canWrite} />}
        {showBills && page === 'compare' && <Comparison bills={bills} years={years} selection={comparison} onChange={setComparison}
          metric={comparisonMetric} onMetricChange={setComparisonMetric} />}
        {showBills && page === 'history' && <History bills={bills} years={years} year={historyYear} onYearChange={setHistoryYear}
          onEdit={(bill) => setForm({ bill })} onDelete={(bill) => setDeletion({ bill })} />}

        <footer className="footer">
          <p>{demo ? 'ข้อมูลตัวอย่างเก็บแยกจากรายการของบ้าน'
            : cloud.status === 'local' ? 'รายการของบ้านเก็บในเบราว์เซอร์นี้' : 'พื้นที่จัดเก็บของบ้านบน Firebase'}</p>
          {canWrite && <div className="flex flex-wrap gap-1">
            {!demo && <button className="button export-button" type="button" onClick={() => setImportOpen(true)}>
              <Upload size={19} /> นำเข้าข้อมูลสำรอง
            </button>}
            <button className="button export-button" type="button" onClick={() => exportBills(bills, demo)}>
              <Download size={19} /> ส่งออกข้อมูลสำรอง
            </button>
          </div>}
        </footer>
      </main>

      {form && <BillForm bill={form.bill} bills={bills} onClose={() => setForm(null)} onSave={saveBill} />}
      {importOpen && <ImportBills onClose={() => setImportOpen(false)} onImport={importBills} />}
      {deletion && (
        <Modal title="ลบรายการค่าไฟ" onClose={() => { if (!deleting) setDeletion(null) }}>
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
              <button className="button secondary" type="button" disabled={deleting} onClick={() => setDeletion(null)}>ยกเลิก</button>
              <button className="button danger" type="button" disabled={deleting || deletion.changed} onClick={deleteBill}>
                <Trash2 size={18} /> {deleting ? 'กำลังลบ…' : 'ยืนยันลบ'}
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
