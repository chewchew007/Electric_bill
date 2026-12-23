import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth'
import {
  collection, connectFirestoreEmulator, doc, getFirestore, onSnapshot, runTransaction,
} from 'firebase/firestore'
import { billChanged, isBill, sortBills, type Bill, type ImportResult } from './bills'
import { firebaseConfig } from './firebaseConfig'

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const database = getFirestore(app)

if (import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATORS === 'true') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(database, '127.0.0.1', 8080)
}

const billsCollection = collection(database, 'bills')
let signIn: Promise<string> | undefined

export function deviceId() {
  signIn ??= auth.authStateReady()
    .then(async () => (auth.currentUser ?? (await signInAnonymously(auth)).user).uid)
    .catch((error: unknown) => {
      signIn = undefined
      throw error
    })
  return signIn
}

export function watchBills(onBills: (bills: Bill[]) => void, onError: (error: Error) => void) {
  return onSnapshot(billsCollection, { includeMetadataChanges: true }, (snapshot) => {
    if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return
    const bills: unknown[] = snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id }))
    if (bills.every(isBill)) onBills(sortBills(bills))
    else onError(new Error('Invalid Firestore bill data'))
  }, onError)
}

function fields({ amount, units, note }: Bill) {
  return {
    ...(amount === undefined ? {} : { amount }),
    ...(units === undefined ? {} : { units }),
    ...(note?.trim() ? { note } : {}),
  }
}

export async function saveCloudBill(bill: Bill, previous: Bill | undefined) {
  const reference = doc(billsCollection, bill.id)
  return runTransaction(database, async (transaction) => {
    const current = (await transaction.get(reference)).data() as Omit<Bill, 'id'> | undefined
    if (current ? !previous || billChanged(previous, { ...current, id: bill.id }) : previous) return false
    transaction.set(reference, fields(bill))
    return true
  })
}

export async function deleteCloudBill(bill: Bill) {
  const reference = doc(billsCollection, bill.id)
  return runTransaction(database, async (transaction) => {
    const current = (await transaction.get(reference)).data() as Omit<Bill, 'id'> | undefined
    if (current && billChanged(bill, { ...current, id: bill.id })) return false
    if (current) transaction.delete(reference)
    return true
  })
}

export async function importCloudBills(bills: Bill[]): Promise<ImportResult> {
  const result = { added: 0, skipped: 0 }
  // Each entry needs one rules-checked read and at most one write.
  const batchSize = 10
  for (let start = 0; start < bills.length; start += batchSize) {
    const batch = bills.slice(start, start + batchSize)
    try {
      const added = await runTransaction(database, async (transaction) => {
        const records = await Promise.all(batch.map((bill) => transaction.get(doc(billsCollection, bill.id))))
        const missing = batch.filter((_, index) => !records[index].exists())
        missing.forEach((bill) => transaction.set(doc(billsCollection, bill.id), fields(bill)))
        return missing.length
      })
      result.added += added
      result.skipped += batch.length - added
    } catch {
      const progress = result.added > 0 ? `เพิ่มสำเร็จแล้ว ${result.added} รายการ ` : ''
      throw new Error(`${progress}นำเข้าไม่ครบ ตรวจสอบอินเทอร์เน็ตและสิทธิ์ แล้วลองใช้ไฟล์เดิมอีกครั้ง`)
    }
  }
  return result
}
