/**
 * How much the pill may move. A dashboard with its own «Effektlar» switch or a "less motion" setting puts them on <html>:
 *   data-fx="off"          effects off: a plain short slide, no lift, no glass
 *   data-motion="reduced"  less motion: the pill is simply there
 * and the device's own setting (prefers-reduced-motion) always counts.
 */
export function pillMotionNow(): 'full' | 'plain' | 'none' {
  const root = document.documentElement
  if (root.dataset.motion === 'reduced' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'none'
  return root.dataset.fx === 'off' ? 'plain' : 'full'
}
