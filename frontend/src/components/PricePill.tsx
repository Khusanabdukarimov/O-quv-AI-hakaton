import { fmtPrice } from './price'
import './price.css'

export function PricePill({ price, className = '' }: { price?: number; className?: string }) {
  const paid = !!price && price > 0
  return <span className={'price-pill num' + (paid ? ' paid' : '') + (className ? ' ' + className : '')}>{fmtPrice(price)}</span>
}
