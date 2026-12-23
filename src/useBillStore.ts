import { useEffect, useState } from 'react'
import { billChanged, demoStorageKey, loadBills, sortBills, storageKey, type Bill } from './bills'
import { firebaseMode } from './firebaseConfig'

type CloudState = { status: 'local' | 'invalid' | 'connecting' | 'ready' | 'denied' | 'error'; uid?: string }

export function useBillStore(demo: boolean) {
  const mode = demo ? 'local' : firebaseMode
  const key = demo ? demoStorageKey : storageKey
  const [initial] = useState(() => mode === 'local' ? loadBills(key) : { bills: [], warning: '' })
  const [bills, setBills] = useState<Bill[]>(initial.bills)
  const [cloud, setCloud] = useState<CloudState>({ status: mode === 'cloud' ? 'connecting' : mode })
  const [attempt, setAttempt] = useState(0)
  const canWrite = cloud.status === 'ready' || (cloud.status === 'local' && !initial.warning)

  useEffect(() => {
    if (mode !== 'cloud') return
    let closed = false
    let unsubscribe: (() => void) | undefined

    function failure(error: unknown, uid?: string) {
      if (closed) return
      const denied = error instanceof Error && 'code' in error && error.code === 'permission-denied'
      setBills([])
      setCloud({ status: denied ? 'denied' : 'error', uid })
    }

    async function connect() {
      let uid: string | undefined
      try {
        const { deviceId, watchBills } = await import('./firebaseBills')
        uid = await deviceId()
        if (closed) return
        unsubscribe = watchBills((next) => {
          if (closed) return
          setBills(next)
          setCloud({ status: 'ready', uid })
        }, (error) => failure(error, uid))
      } catch (error) {
        failure(error, uid)
      }
    }

    void connect()
    return () => {
      closed = true
      unsubscribe?.()
    }
  }, [mode, attempt])

  function retry() {
    setCloud({ status: 'connecting' })
    setAttempt(attempt + 1)
  }

  function currentLocalBills() {
    const stored = loadBills(key)
    if (stored.warning) throw new Error(stored.warning)
    return stored.bills
  }

  function writeLocalBills(next: Bill[]) {
    const sorted = sortBills(next)
    localStorage.setItem(key, JSON.stringify(sorted))
    setBills(sorted)
  }

  async function saveBill(bill: Bill, previous: Bill | undefined) {
    if (!canWrite) throw new Error('Bill store unavailable')
    if (mode === 'cloud') return (await import('./firebaseBills')).saveCloudBill(bill, previous)
    const stored = currentLocalBills()
    const current = stored.find((entry) => entry.id === bill.id)
    if (current ? !previous || billChanged(previous, current) : previous) {
      setBills(stored)
      return false
    }
    writeLocalBills([...stored.filter((entry) => entry.id !== bill.id), bill])
    return true
  }

  async function deleteBill(bill: Bill) {
    if (!canWrite) throw new Error('Bill store unavailable')
    if (mode === 'cloud') return (await import('./firebaseBills')).deleteCloudBill(bill)
    const stored = currentLocalBills()
    const current = stored.find((entry) => entry.id === bill.id)
    if (current && billChanged(bill, current)) {
      setBills(stored)
      return false
    }
    if (current) writeLocalBills(stored.filter((entry) => entry.id !== bill.id))
    else setBills(stored)
    return true
  }

  async function importBills(records: Bill[]) {
    if (!canWrite) throw new Error('ยังไม่พร้อมนำเข้าข้อมูล')
    if (mode === 'cloud') return (await import('./firebaseBills')).importCloudBills(records)
    const stored = currentLocalBills()
    const existing = new Set(stored.map((bill) => bill.id))
    const missing = records.filter((bill) => !existing.has(bill.id))
    if (missing.length > 0) writeLocalBills([...stored, ...missing])
    else setBills(stored)
    return { added: missing.length, skipped: records.length - missing.length }
  }

  return { bills, cloud, canWrite, retry, warning: initial.warning, saveBill, deleteBill, importBills }
}
