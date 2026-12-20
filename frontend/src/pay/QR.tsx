import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

/** URL'ni skanerlanadigan QR (SVG) sifatida chizadi. ECC M. */
export function QR({ value, size = 196 }: { value: string; size?: number }) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    let live = true
    QRCode.toString(value, { type: 'svg', errorCorrectionLevel: 'M', margin: 1, color: { dark: '#171717', light: '#ffffff' } })
      .then((s) => live && setSvg(s)).catch(() => live && setSvg(''))
    return () => { live = false }
  }, [value])
  return <div className="qr" style={{ width: size, height: size }} role="img" aria-label="To'lov QR kodi" data-qr={value} dangerouslySetInnerHTML={{ __html: svg }} />
}
