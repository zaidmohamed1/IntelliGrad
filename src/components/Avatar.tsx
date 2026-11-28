interface AvatarProps {
  initials: string
  size?: number
  color?: string
  bg?: string
}

export default function Avatar({ initials, size = 32, color = '#4274D9', bg = 'rgba(66,116,217,0.12)' }: AvatarProps) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: bg, color, display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.38, fontWeight: 700, flexShrink: 0,
      fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
    }}>
      {initials}
    </div>
  )
}
