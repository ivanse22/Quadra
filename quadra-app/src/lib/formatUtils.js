export const formatCompact = (n) => {
  const val = Math.round(n || 0)
  if (Math.abs(val) >= 1000000) {
    return `$${new Intl.NumberFormat('es-CO', { notation: 'compact', maximumFractionDigits: 1 }).format(val).replace(/\s+/g, '')}`
  }
  if (Math.abs(val) >= 1000) return `$${Math.round(val / 1000)}k`
  return `$${val.toLocaleString('es-CO')}`
}

export const formatExact = (n) => `$${Math.round(n || 0).toLocaleString('es-CO')}`

export const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'Q'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

const AVATAR_PALETTE = [
  { bg: '#E0F2FE', fg: '#0369A1' },
  { bg: '#FCE7F3', fg: '#BE185D' },
  { bg: '#EDE9FE', fg: '#6D28D9' },
  { bg: '#DCFCE7', fg: '#15803D' },
  { bg: '#FEF3C7', fg: '#B45309' },
  { bg: '#F1F5F9', fg: '#334155' },
]

export const getAvatarStyle = (name = '') => {
  let hash = 0
  for (let i = 0; i < name.length; i += 1) hash = (hash + name.charCodeAt(i)) % AVATAR_PALETTE.length
  return AVATAR_PALETTE[hash]
}
