import { motion } from 'framer-motion'

const variants = {
  primary: 'bg-primary-container text-on-primary-container font-semibold',
  ghost:   'bg-transparent border border-white/20 text-on-surface font-semibold',
}

export default function Button({
  children,
  variant = 'primary',
  className = '',
  onClick,
  disabled = false,
  type = 'button',
}) {
  return (
    <motion.button
      type={type}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      onClick={onClick}
      disabled={disabled}
      className={[
        'inline-flex items-center justify-center gap-2',
        'px-6 py-3 rounded text-sm leading-none',
        'font-body transition-opacity duration-150',
        'select-none outline-none',
        'focus-visible:ring-1 focus-visible:ring-primary-container',
        disabled ? 'opacity-40 pointer-events-none' : 'active:opacity-80',
        variants[variant],
        className,
      ].join(' ')}
    >
      {children}
    </motion.button>
  )
}
