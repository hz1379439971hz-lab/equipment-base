import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import BottomNav from './components/BottomNav'
import Inventory from './pages/Inventory'
import Planner   from './pages/Planner'
import Notes     from './pages/Notes'
import Pack      from './pages/Pack'

const PAGES = {
  inventory: Inventory,
  planner:   Planner,
  notes:     Notes,
  pack:      Pack,
}

export default function App() {
  const [tab, setTab] = useState('inventory')
  const Page = PAGES[tab]

  return (
    <div className="flex flex-col h-screen bg-surface overflow-hidden">
      <main className="flex-1 overflow-y-auto overscroll-none">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="h-full"
          >
            <Page />
          </motion.div>
        </AnimatePresence>
      </main>

      <BottomNav active={tab} onChange={setTab} />
    </div>
  )
}
