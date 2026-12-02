export const fmtPts = (p: number) => String(p).replace('.', ',')
export const plural = (n: number, s: string, p = s + 's') => (n > 1 ? p : s)
