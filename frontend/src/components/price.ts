/** 45000 -> "45 000 so'm", 0 -> "Bepul" */
export const fmtPrice = (n?: number) => (!n ? 'Bepul' : `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}\u00a0so'm`)
