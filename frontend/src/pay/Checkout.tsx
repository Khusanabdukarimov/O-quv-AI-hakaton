import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Video } from '../types'
import { useAuth } from '../auth'
import { errMsg } from '../utils'
import { Drawer } from '../components/Drawer'
import { Poster } from '../components/Poster'
import { Segmented } from '../components/Segmented'
import { fmtPrice } from '../components/price'
import { cardBrand, luhn, payApi, TEST_CARDS, TEST_OTP, type PayMethod, type Payment } from './payApi'
import { QR } from './QR'
import './pay.css'

const METHODS = [['card', 'Karta'], ['click', 'Click'], ['payme', 'Payme']] as const

const fmtCard = (d: string) => d.slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ')
const fmtExp = (d: string) => (d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2, 4) : d)

export function TestBadge() {
  return <span className="pay-test">Test rejim — pul yechilmaydi</span>
}

export function SuccessMark() {
  return (
    <svg className="pay-check" viewBox="0 0 52 52" width="64" height="64" aria-hidden>
      <circle cx="26" cy="26" r="24" />
      <path d="M15 27l7 7 15-16" />
    </svg>
  )
}

/** Sotib olish oynasi: karta (+SMS kod) yoki Click/Payme QR. Test rejim. */
export function Checkout({ v, open, onClose, onPaid }: { v: Video; open: boolean; onClose: () => void; onPaid: () => void }) {
  const { user } = useAuth()
  const nav = useNavigate()
  const [method, setMethod] = useState<PayMethod>('card')
  const [pay, setPay] = useState<Payment | null>(null)
  const [num, setNum] = useState('')
  const [exp, setExp] = useState('')
  const [otp, setOtp] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [left, setLeft] = useState(60)
  const [done, setDone] = useState(false)
  const otpRef = useRef<HTMLInputElement>(null)
  const qrCache = useRef<Partial<Record<PayMethod, Payment>>>({})

  useEffect(() => {
    if (!open) return
    setErr(''); setOtp(''); setDone(false)
  }, [open])

  // QR usuli tanlanganda to'lov yaratiladi
  useEffect(() => {
    if (!open || !user || method === 'card' || done) return
    const cached = qrCache.current[method]
    if (cached && cached.status !== 'expired' && cached.status !== 'failed') { setPay(cached); return }
    let live = true
    setPay(null); setErr('')
    payApi.create(v, method).then((p) => { if (live) { qrCache.current[method] = p; setPay(p) } }).catch((e) => live && setErr(errMsg(e)))
    return () => { live = false }
  }, [open, method, user, v, done])

  // QR holati: har 1.5 soniyada so'raladi
  useEffect(() => {
    if (!open || !pay || pay.method === 'card' || pay.status === 'paid' || done) return
    const t = setInterval(() => {
      payApi.get(pay.id).then((p) => {
        qrCache.current[p.method] = p
        setPay(p)
        if (p.status === 'paid') finish()
      }).catch(() => {})
    }, 1500)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pay?.id, pay?.status, done])

  // SMS qayta yuborish taymeri
  useEffect(() => {
    if (pay?.status !== 'otp_sent' || left <= 0) return
    const t = setTimeout(() => setLeft((x) => x - 1), 1000)
    return () => clearTimeout(t)
  }, [pay?.status, left])

  const finish = () => {
    setDone(true)
    onPaid()
  }

  if (!user) {
    return (
      <Drawer open={open} onClose={onClose} title="Sotib olish">
        <div className="pay-empty">
          <p>Videoni sotib olish uchun avval tizimga kiring.</p>
          <button className="btn btn-lg btn-block" onClick={() => nav('/kirish')}>Kirish</button>
        </div>
      </Drawer>
    )
  }

  const digits = num.replace(/\D/g, '')
  const brand = cardBrand(digits)
  const cardOk = digits.length === 16 && luhn(digits) && !!brand && exp.replace(/\D/g, '').length === 4

  const submitCard = async () => {
    setBusy(true); setErr('')
    try {
      let p = pay && pay.method === 'card' && (pay.status === 'pending' || pay.status === 'otp_sent') ? pay : await payApi.create(v, 'card')
      p = await payApi.card(p.id, digits, exp)
      setPay(p); setLeft(60); setOtp('')
      setTimeout(() => otpRef.current?.focus(), 50)
    } catch (e) { setErr(errMsg(e)) } finally { setBusy(false) }
  }
  const submitOtp = async (code = otp) => {
    if (!pay || code.length !== 6) return
    setBusy(true); setErr('')
    try {
      const p = await payApi.confirm(pay.id, code)
      setPay(p)
      if (p.status === 'paid') finish()
    } catch (e) {
      setErr(errMsg(e)); setOtp('')
      payApi.get(pay.id).then(setPay).catch(() => {})
    } finally { setBusy(false) }
  }
  const resend = async () => {
    if (!pay) return
    setBusy(true); setErr('')
    try { setPay(await payApi.card(pay.id, digits, exp)); setLeft(60) } catch (e) { setErr(errMsg(e)) } finally { setBusy(false) }
  }
  const restart = () => { setPay(null); setErr(''); setOtp(''); qrCache.current = {} }

  const fillTest = (i: number) => { setNum(TEST_CARDS[i].number); setExp(TEST_CARDS[i].expiry); setErr('') }

  return (
    <Drawer open={open} onClose={onClose} title={done ? "To'lov qabul qilindi" : 'Sotib olish'}>
      <div className="pay">
        {done ? (
          <div className="pay-done" data-testid="pay-success">
            <SuccessMark />
            <h3>To'lov muvaffaqiyatli</h3>
            <p className="muted">{fmtPrice(v.price_uzs)} · {pay?.card_mask || (pay?.method === 'click' ? 'Click' : pay?.method === 'payme' ? 'Payme' : '')}</p>
            <p>Video ochildi — endi to'liq ko'rishingiz mumkin.</p>
            <button className="btn btn-lg btn-block" onClick={onClose}>Ko'rishni boshlash</button>
          </div>
        ) : (
          <>
            <div className="pay-order">
              <div className="pay-poster"><Poster v={v} showDuration={false} /></div>
              <div className="pay-order-text">
                <div className="pay-order-title">{v.title}</div>
                <div className="muted small">{v.author.full_name}</div>
                <div className="pay-amount num">{fmtPrice(v.price_uzs)}</div>
              </div>
            </div>
            <TestBadge />

            <Segmented items={METHODS} value={method} onPick={(k) => { setMethod(k); setErr('') }} label="To'lov usuli" className="pay-seg" />

            {method === 'card' && (pay?.method !== 'card' || pay.status === 'pending' || pay.status === 'failed' || pay.status === 'expired') && (
              <form className="pay-card" onSubmit={(e) => { e.preventDefault(); if (cardOk) submitCard() }}>
                {(pay?.status === 'failed' || pay?.status === 'expired') && pay.method === 'card' && (
                  <div className="pay-err">{pay.status === 'failed' ? "To'lov bekor qilindi. Qaytadan urinib ko'ring." : "To'lov muddati tugadi."} <button type="button" className="text-link" onClick={restart}>Yangi to'lov</button></div>
                )}
                <label className="pay-field">
                  <span>Karta raqami</span>
                  <div className="pay-input-wrap">
                    <input inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000" value={num} aria-label="Karta raqami"
                      onChange={(e) => { setNum(fmtCard(e.target.value.replace(/\D/g, ''))); setErr('') }} className="num" />
                    {brand && <span className={'pay-brand ' + brand.toLowerCase()}>{brand}</span>}
                  </div>
                </label>
                <label className="pay-field pay-exp">
                  <span>Amal qilish muddati</span>
                  <input inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" value={exp} aria-label="Amal qilish muddati"
                    onChange={(e) => { setExp(fmtExp(e.target.value.replace(/\D/g, '').slice(0, 4))); setErr('') }} className="num" />
                </label>
                {digits.length === 16 && !luhn(digits) && <div className="pay-err">Karta raqami noto'g'ri</div>}
                {err && <div className="pay-err" role="alert">{err}</div>}
                <button className="btn btn-lg btn-block" disabled={!cardOk || busy}>{busy ? 'Tekshirilmoqda…' : `To'lash · ${fmtPrice(v.price_uzs)}`}</button>
                <div className="pay-hint small">
                  Test kartalar: {TEST_CARDS.map((c, i) => <button type="button" key={c.number} className="text-link num" onClick={() => fillTest(i)}>{c.number} ({c.expiry})</button>)} · SMS kod <b className="num">{TEST_OTP}</b>
                </div>
              </form>
            )}

            {method === 'card' && pay?.method === 'card' && pay.status === 'otp_sent' && (
              <form className="pay-otp" onSubmit={(e) => { e.preventDefault(); submitOtp() }}>
                <p className="small">SMS kod <b className="num">+998 •• ••• •• 12</b> raqamiga yuborildi ({pay.card_brand} {pay.card_mask})</p>
                <label className="otp-boxes" onClick={() => otpRef.current?.focus()}>
                  <input ref={otpRef} className="otp-hidden" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} aria-label="SMS kod"
                    onChange={(e) => { const c = e.target.value.replace(/\D/g, '').slice(0, 6); setOtp(c); if (c.length === 6) submitOtp(c) }} />
                  {Array.from({ length: 6 }, (_, i) => <span key={i} className={'otp-box num' + (i === otp.length ? ' on' : '')}>{otp[i] ?? ''}</span>)}
                </label>
                {err && <div className="pay-err" role="alert">{err}</div>}
                <button className="btn btn-lg btn-block" disabled={otp.length !== 6 || busy}>{busy ? 'Tasdiqlanmoqda…' : 'Tasdiqlash'}</button>
                <div className="pay-row small">
                  {left > 0 ? <span className="muted num">Qayta yuborish: 0:{String(left).padStart(2, '0')}</span> : <button type="button" className="text-link" onClick={resend}>Kodni qayta yuborish</button>}
                  <button type="button" className="text-link" onClick={restart}>Boshqa karta</button>
                </div>
                <div className="pay-hint small">Test SMS kod: <b className="num">{TEST_OTP}</b></div>
              </form>
            )}

            {method !== 'card' && (
              <div className="pay-qr">
                {pay && pay.method === method && pay.qr_url ? (
                  <>
                    <div className={'pay-qr-box ' + method}>
                      <QR value={pay.qr_url} />
                      <span className={'pay-qr-logo ' + method}>{method === 'click' ? 'Click' : 'Payme'}</span>
                    </div>
                    <p><b>Telefoningizda skanerlang</b></p>
                    <p className="muted small">{method === 'click' ? 'Click' : 'Payme'} ilovasida yoki kamera orqali QR kodni oching va to'lovni tasdiqlang.</p>
                    <div className={'pay-live ' + pay.status} aria-live="polite">
                      <span className="dot" />
                      {pay.status === 'paid' ? "To'landi" : pay.status === 'expired' ? 'Muddati tugadi' : "To'lov kutilmoqda…"}
                    </div>
                    {pay.status === 'expired' && <button className="btn btn-secondary btn-block" onClick={restart}>Yangi QR</button>}
                    <a className="text-link small" href={pay.qr_url} target="_blank" rel="noreferrer" data-testid="qr-link">Havolani ochish</a>
                  </>
                ) : err ? <div className="pay-err" role="alert">{err}</div> : <div className="skeleton pay-qr-skel" />}
              </div>
            )}
          </>
        )}
      </div>
    </Drawer>
  )
}
