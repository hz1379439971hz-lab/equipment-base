export default function Chip({ label, className = '', technical = false }) {
  return (
    <span
      className={[
        'inline-flex items-center',
        'px-2 py-0.5',
        'bg-surface-container-high',
        'text-on-surface-variant',
        'rounded',
        'select-none whitespace-nowrap',
        className,
      ].join(' ')}
      style={{
        border:        technical ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(255,255,255,0.08)',
        borderLeft:    technical ? '2px solid rgba(226,27,27,0.5)'    : '1px solid rgba(255,255,255,0.08)',
        fontFamily:    'Inter, sans-serif',
        fontWeight:    500,
        fontSize:      13,
        letterSpacing: '0.06em',
      }}
    >
      {label}
    </span>
  )
}
