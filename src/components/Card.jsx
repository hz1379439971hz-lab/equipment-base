import { motion } from 'framer-motion'

const CARD_STYLE = {
  background:   'linear-gradient(135deg, #1c1b1b 0%, #201f1f 100%)',
  border:       '1px solid rgba(255,255,255,0.1)',
  borderTop:    '1px solid rgba(255,255,255,0.06)',
  boxShadow:    '0 4px 24px rgba(0,0,0,0.4)',
  borderRadius: 8,
}

export default function Card({ children, className = '', onClick }) {
  const isInteractive = typeof onClick === 'function'

  return (
    <motion.div
      onClick={onClick}
      whileTap={isInteractive ? { scale: 0.985 } : undefined}
      style={CARD_STYLE}
      className={[
        'p-4',
        isInteractive ? 'cursor-pointer' : '',
        'transition-colors duration-150',
        className,
      ].join(' ')}
    >
      {children}
    </motion.div>
  )
}
