import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { errMsg } from '../utils'
import { fmtPrice } from '../components/price'
import { payApi, type PayInfo } from './payApi'
import { SuccessMark, TestBadge } from './Checkout'
import './pay.css'

/** QR ochadigan sahifa: to'lovchi (Click/Payme ilovasi o'rnida) to'lovni tasdiqlaydi. Kirish shart emas. */
export function PayPage() {
  const { token = '' } = useParams()
  const [info, setInfo] = useState<PayInfo | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { payApi.info(token).then(setInfo).catch((e) => setErr(errMsg(e))) }, [token])

  const pay = async () => {
    setBusy(true); setErr('')
    try { setInfo(await payApi.payQR(token)) } catch (e) { setErr(errMsg(e)) } finally { setBusy(false) }
  }
  const brand = info?.method === 'payme' ? 'Payme' : 'Click'

  return (
    <div className="paypage">
      <div className="paypage-card card">
        <div className={'paypage-brand ' + (info?.method ?? 'click')}>{brand}</div>
        <TestBadge />
        {!info && !err && <div className="skeleton pay-qr-skel" />}
        {err && !info && <p className="pay-err" role="alert">{err}</p>}
        {info && (info.status === 'paid' ? (
          <div className="pay-done" data-testid="pay-success">
            <SuccessMark />
            <h3>To'lov qabul qilindi</h3>
            <p className="pay-amount num">{fmtPrice(info.amount_uzs)}</p>
            <p className="muted small">{info.merchant} · {info.video_title}</p>
            <p className="small">Kompyuteringizdagi sahifa avtomatik yangilanadi.</p>
          </div>
        ) : (
          <>
            <div className="paypage-row"><span className="muted">Qabul qiluvchi</span><b>{info.merchant}</b></div>
            <div className="paypage-row"><span className="muted">Mahsulot</span><b>{info.video_title}</b></div>
            <div className="paypage-sum num">{fmtPrice(info.amount_uzs)}</div>
            {info.status === 'expired' || info.status === 'failed'
              ? <p className="pay-err">{info.status === 'expired' ? "To'lov muddati tugadi — saytdan yangi QR oling." : "To'lov bekor qilingan."}</p>
              : <button className="btn btn-lg btn-block" onClick={pay} disabled={busy}>{busy ? "To'lanmoqda…" : "To'lash"}</button>}
            {err && <p className="pay-err" role="alert">{err}</p>}
          </>
        ))}
        <Link to="/" className="text-link small">OquvAI</Link>
      </div>
    </div>
  )
}
