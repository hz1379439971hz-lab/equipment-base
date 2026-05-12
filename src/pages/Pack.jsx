import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Card from '../components/Card'
import Chip from '../components/Chip'
import {
  getAllPacks,
  addPack as addPackDB,
  deletePack as deletePackDB,
  toggleItemPacked,
  getAllEquipment,
  getTasksByDate,
} from '../db/index.js'

/* ── calendar constants ── */
const WEEKDAYS     = ['日','一','二','三','四','五','六']
const WEEKDAY_HDRS = ['日','一','二','三','四','五','六']
const MONTHS       = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月']
function toKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}
const TODAY_KEY = toKey(new Date())

/* ── icons ── */
function PlusIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  )
}
function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}
function TrashIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  )
}
function BackpackIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" className="text-surface-container-highest">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  )
}
function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  )
}
function ChevronLeft() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  )
}
function ChevronRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  )
}
function ChevronDown() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

/* ── ProgressRing ── */
function ProgressRing({ packed, total }) {
  const pct = total === 0 ? 0 : packed / total
  const r = 14
  const circ = 2 * Math.PI * r
  const dash = circ * pct
  return (
    <svg width="36" height="36" viewBox="0 0 36 36">
      <circle cx="18" cy="18" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2.5" />
      <circle cx="18" cy="18" r={r} fill="none" stroke={pct === 1 ? '#adc6ff' : '#e21b1b'} strokeWidth="2.5"
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeDashoffset={circ / 4}
        strokeLinecap="round"
      />
      <text x="18" y="22" textAnchor="middle" fill={pct === 1 ? '#adc6ff' : '#e5e2e1'}
        fontSize="9" fontWeight="700" fontFamily="Inter,sans-serif">
        {packed}/{total}
      </text>
    </svg>
  )
}

/* ── PackCard ── */
function PackCard({ pack, equipmentMap, onOpen, onDelete }) {
  const packed = pack.items.filter(i => i.packed).length
  const total  = pack.items.length
  const done   = packed === total && total > 0

  return (
    <Card onClick={onOpen}>
      <div className="flex items-start gap-4">
        <ProgressRing packed={packed} total={total} />

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-display text-headline-md text-on-surface leading-tight truncate">{pack.title}</h3>
            <button
              onClick={e => { e.stopPropagation(); onDelete(pack.id) }}
              className="flex-shrink-0 text-outline hover:text-error transition-colors duration-150"
              aria-label="删除"
            >
              <TrashIcon />
            </button>
          </div>

          <p className="font-body text-label-caps text-outline mb-2">{pack.date || '未设日期'}</p>

          <div className="flex flex-wrap gap-2">
            {pack.items.slice(0, 3).map(({ equipmentId, packed: p }) => {
              const eq = equipmentMap.get(equipmentId)
              return eq ? (
                <Chip key={equipmentId} label={eq.name}
                  className={p ? 'opacity-40 line-through' : ''} />
              ) : null
            })}
            {pack.items.length > 3 && (
              <span className="inline-flex items-center px-2 py-0.5 font-mono text-mono-data rounded border whitespace-nowrap"
                style={{ borderColor: '#e21b1b', color: '#e21b1b', background: 'transparent' }}>
                +{pack.items.length - 3}
              </span>
            )}
          </div>
        </div>
      </div>

      {done && (
        <div className="mt-3 pt-3 border-t border-white/5 text-center">
          <span className="font-body text-label-caps text-tertiary tracking-widest">ALL PACKED ✓</span>
        </div>
      )}
    </Card>
  )
}

/* ── PackDetail ── */
function PackDetail({ pack, equipmentMap, onClose, onToggle }) {
  if (!pack) return null
  const packed = pack.items.filter(i => i.packed).length
  const total  = pack.items.length

  return createPortal(
    <AnimatePresence>
      {pack && (
        <>
          <motion.div
            key="bd"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
          />
          <motion.div
            key="detail"
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            style={{
              position: 'fixed', top: 0, right: 0, bottom: 0, width: '100%', maxWidth: 480,
              zIndex: 9999,
              background: 'rgba(19,19,19,0.98)',
              backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
              borderLeft: '1px solid rgba(255,255,255,0.08)',
              display: 'flex', flexDirection: 'column',
            }}
          >
            <div className="flex items-center gap-3 px-5 pt-12 pb-4 flex-shrink-0">
              <button onClick={onClose} className="text-outline hover:text-on-surface transition-colors"><BackIcon /></button>
              <div className="flex-1 min-w-0">
                <h2 className="font-display text-headline-md text-on-surface truncate">{pack.title}</h2>
                <p className="font-body text-label-caps text-outline mt-0.5">{pack.date || '未设日期'} · {packed}/{total} 已装</p>
              </div>
              <ProgressRing packed={packed} total={total} />
            </div>

            <div className="flex-1 overflow-y-auto px-5 pb-12">
              <div className="space-y-2">
                {[...pack.items]
                  .sort((a, b) => {
                    const aM = equipmentMap.get(a.equipmentId)?.status === '维护中' ? 1 : 0
                    const bM = equipmentMap.get(b.equipmentId)?.status === '维护中' ? 1 : 0
                    return aM - bM
                  })
                  .map(({ equipmentId, packed: p }) => {
                    const eq = equipmentMap.get(equipmentId)
                    if (!eq) return null
                    const isMaintenance = eq.status === '维护中'
                    const isInUse       = eq.status === '使用中'
                    return (
                      <motion.button
                        key={equipmentId}
                        layout
                        onClick={() => !isMaintenance && onToggle(pack.id, equipmentId)}
                        style={isMaintenance ? { opacity: 0.4, cursor: 'default' } : {}}
                        className="w-full flex items-center gap-4 bg-surface-container-low border border-white/10 rounded-lg px-4 py-3.5 transition-colors duration-150 text-left"
                      >
                        <motion.div
                          animate={{
                            backgroundColor: isMaintenance ? 'transparent' : p ? '#006ee7' : 'transparent',
                            borderColor: isMaintenance ? 'rgba(255,255,255,0.1)' : p ? '#006ee7' : 'rgba(255,255,255,0.2)',
                          }}
                          transition={{ duration: 0.15 }}
                          className="w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                        >
                          {p && !isMaintenance && (
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          )}
                        </motion.div>

                        <div className="flex-1 min-w-0">
                          <p className={['font-body text-label-caps uppercase tracking-widest mb-0.5', p ? 'text-outline/50' : 'text-outline'].join(' ')}>
                            {eq.brand && eq.brand !== '—' ? eq.brand : eq.category}
                          </p>
                          <p className={['font-display text-body-lg leading-tight', p ? 'line-through text-outline' : 'text-on-surface'].join(' ')}>
                            {eq.name}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          {isInUse && (
                            <span className="text-[10px] font-body px-1.5 py-0.5 rounded"
                              style={{ color: '#fb923c', background: 'rgba(251,146,60,0.12)', border: '1px solid rgba(251,146,60,0.25)' }}>
                              使用中
                            </span>
                          )}
                          {isMaintenance && (
                            <span className="text-[10px] font-body px-1.5 py-0.5 rounded"
                              style={{ color: '#facc15', background: 'rgba(250,204,21,0.12)', border: '1px solid rgba(250,204,21,0.25)' }}>
                              维护中
                            </span>
                          )}
                          <Chip label={eq.category} className={p ? 'opacity-30' : ''} />
                        </div>
                      </motion.button>
                    )
                  })}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  )
}

/* ── AddPackSheet ── */
const PHASE = { DATE: 'date', NO_TASK: 'noTask', REVIEW: 'review' }
const PRI_COLOR = { high: '#e21b1b', medium: '#ff5625', low: '#5d5d5d' }

function AddPackSheet({ open, onClose, onAdd, equipmentList }) {
  const [phase,     setPhase]     = useState(PHASE.DATE)
  const [date,      setDate]      = useState(TODAY_KEY)
  const [name,      setName]      = useState('')
  const [dayTasks,  setDayTasks]  = useState([])
  const [selected,  setSelected]  = useState([])
  const [calOpen,   setCalOpen]   = useState(false)
  const [viewYear,  setViewYear]  = useState(() => new Date().getFullYear())
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth())

  useEffect(() => {
    if (open) {
      const now = new Date()
      setPhase(PHASE.DATE); setDate(toKey(now)); setName('')
      setDayTasks([]); setSelected([]); setCalOpen(false)
      setViewYear(now.getFullYear()); setViewMonth(now.getMonth())
    }
  }, [open])

  function prevMonth() {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11) }
    else setViewMonth(m => m - 1)
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0) }
    else setViewMonth(m => m + 1)
  }

  const firstDay    = new Date(viewYear, viewMonth, 1).getDay()
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const cells = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)]
  while (cells.length % 7 !== 0) cells.push(null)

  const [dy, dm, dd] = date.split('-').map(Number)
  const displayDate  = `${dy}年${dm}月${dd}日 周${WEEKDAYS[new Date(dy, dm-1, dd).getDay()]}`

  async function handleNext() {
    const tasks = await getTasksByDate(date).catch(() => [])
    setDayTasks(tasks)
    setName(`${dy}年${dm}月${dd}日 拍摄打包`)
    if (tasks.length === 0) {
      setPhase(PHASE.NO_TASK)
    } else {
      setSelected(equipmentList.filter(eq => eq.status === '可用').map(eq => eq.id))
      setPhase(PHASE.REVIEW)
    }
  }

  function handleManualProceed() {
    setSelected(equipmentList.filter(eq => eq.status === '可用').map(eq => eq.id))
    setPhase(PHASE.REVIEW)
  }

  function toggleEquip(id) {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  function submit() {
    if (!name.trim() || selected.length === 0) return
    onAdd({
      id: Date.now(), title: name.trim(), date,
      items: selected.map(id => ({ equipmentId: id, packed: false })),
      createdAt: new Date().toISOString(),
    })
    onClose()
  }

  const field = 'w-full bg-white/5 border border-white/10 rounded px-3 py-2.5 text-body-sm font-body text-on-surface outline-none focus:border-white/30 transition-colors duration-150 placeholder:text-outline'

  const byCategory = equipmentList.reduce((acc, eq) => {
    const cat = eq.category || '其他'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(eq)
    return acc
  }, {})

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="bd"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}
          />
          <motion.div key="sheet"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            style={{
              position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 9999,
              height: '88vh', borderRadius: '16px 16px 0 0',
              background: 'rgba(28,27,27,0.97)',
              backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
              borderTop: '1px solid rgba(255,255,255,0.08)',
              display: 'flex', flexDirection: 'column',
            }}
          >
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>
            <div className="flex items-center justify-between px-5 py-4 flex-shrink-0">
              {phase !== PHASE.DATE
                ? <button onClick={() => setPhase(PHASE.DATE)} className="text-outline hover:text-on-surface transition-colors"><BackIcon /></button>
                : <div className="w-5" />
              }
              <h2 className="font-display text-headline-md text-on-surface">新建打包清单</h2>
              <button onClick={onClose} className="text-outline hover:text-on-surface transition-colors"><CloseIcon /></button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 pb-10">

              {/* ── PHASE: DATE ── */}
              {phase === PHASE.DATE && (
                <div className="flex flex-col gap-4">
                  <p className="font-body text-label-caps text-outline uppercase tracking-widest">选择日期</p>

                  <motion.button whileTap={{ scale: 0.98 }} onClick={() => setCalOpen(o => !o)}
                    className="w-full flex items-center justify-between px-3 py-2.5 text-body-sm font-body text-on-surface"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}>
                    <span>{displayDate}</span>
                    <motion.span animate={{ rotate: calOpen ? 180 : 0 }} transition={{ duration: 0.2 }} className="text-outline">
                      <ChevronDown />
                    </motion.span>
                  </motion.button>

                  <AnimatePresence>
                    {calOpen && (
                      <motion.div key="cal"
                        initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }} className="overflow-hidden">
                        <div className="rounded-lg overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.1)', background: '#1c1b1b' }}>
                          <div className="flex items-center justify-between px-4 py-2.5">
                            <button onClick={prevMonth} className="w-8 h-8 flex items-center justify-center text-outline hover:text-on-surface transition-colors"><ChevronLeft /></button>
                            <span className="font-display text-body-sm font-semibold text-on-surface">{viewYear}年 {MONTHS[viewMonth]}</span>
                            <button onClick={nextMonth} className="w-8 h-8 flex items-center justify-center text-outline hover:text-on-surface transition-colors"><ChevronRight /></button>
                          </div>
                          <div className="grid grid-cols-7 px-3 mb-1">
                            {WEEKDAY_HDRS.map(w => (
                              <div key={w} className="flex items-center justify-center py-1">
                                <span className="font-body text-label-caps text-outline">{w}</span>
                              </div>
                            ))}
                          </div>
                          <div className="grid grid-cols-7 px-3 pb-3">
                            {cells.map((num, i) => {
                              if (!num) return <div key={`e-${i}`} />
                              const key   = `${viewYear}-${String(viewMonth+1).padStart(2,'0')}-${String(num).padStart(2,'0')}`
                              const isSel = key === date
                              const isToday = key === TODAY_KEY
                              return (
                                <motion.button key={key} whileTap={{ scale: 0.88 }}
                                  onClick={() => { setDate(key); setCalOpen(false) }}
                                  className="flex items-center justify-center" style={{ height: 36 }}>
                                  <span style={{
                                    width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    background: isSel ? '#e21b1b' : 'transparent',
                                    color: isSel ? '#fff' : isToday ? '#e21b1b' : '#e5e2e1',
                                    fontWeight: 600, fontSize: 14, fontFamily: '"Space Grotesk",sans-serif',
                                  }}>{num}</span>
                                </motion.button>
                              )
                            })}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex justify-end mt-2">
                    <motion.button whileTap={{ scale: 0.97 }} onClick={handleNext}
                      className="px-6 py-2.5 rounded bg-primary-container text-on-primary-container font-body font-semibold text-body-sm">
                      下一步
                    </motion.button>
                  </div>
                </div>
              )}

              {/* ── PHASE: NO_TASK ── */}
              {phase === PHASE.NO_TASK && (
                <div className="flex flex-col items-center gap-5 pt-10">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
                  </svg>
                  <div className="text-center">
                    <p className="font-display text-headline-md text-on-surface mb-1">{displayDate}</p>
                    <p className="font-body text-body-sm text-on-surface-variant">该日期暂无拍摄计划</p>
                  </div>
                  <motion.button whileTap={{ scale: 0.97 }} onClick={handleManualProceed}
                    className="w-full py-3 rounded-lg font-body text-body-sm text-on-surface-variant hover:text-on-surface transition-colors"
                    style={{ border: '1px solid rgba(255,255,255,0.12)' }}>
                    手动选择器材
                  </motion.button>
                </div>
              )}

              {/* ── PHASE: REVIEW ── */}
              {phase === PHASE.REVIEW && (
                <div className="flex flex-col gap-4">
                  <input className={field} placeholder="清单名称 *" value={name}
                    onChange={e => setName(e.target.value)} />

                  {/* 当日任务 */}
                  {dayTasks.length > 0 && (
                    <div>
                      <p className="font-body text-label-caps text-outline uppercase tracking-widest mb-2">当日任务</p>
                      <div className="space-y-1.5">
                        {dayTasks.map(task => (
                          <div key={task.id} className="flex items-center gap-3 px-3 py-2.5 rounded"
                            style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
                            <div className="w-1 self-stretch rounded-full flex-shrink-0"
                              style={{ backgroundColor: PRI_COLOR[task.priority] ?? PRI_COLOR.medium, minHeight: 20 }} />
                            <div className="flex-1 min-w-0">
                              <p className="font-body text-body-sm text-on-surface truncate">{task.title}</p>
                              <p className="font-body text-label-caps text-outline">{task.time}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 器材列表 */}
                  <div>
                    <p className="font-body text-label-caps text-outline uppercase tracking-widest mb-2">
                      器材{dayTasks.length > 0 ? '（已推荐可用器材）' : ''}
                    </p>
                    {equipmentList.length === 0 ? (
                      <p className="font-body text-body-sm text-outline text-center py-4">器材库为空，请先在器材库添加器材</p>
                    ) : (
                      Object.entries(byCategory).map(([cat, items]) => {
                        const sortedEqs = [...items].sort((a, b) => {
                          const aM = a.status === '维护中' ? 1 : 0
                          const bM = b.status === '维护中' ? 1 : 0
                          return aM - bM
                        })
                        return (
                          <div key={cat} className="mb-3">
                            <p className="font-body text-label-caps text-outline uppercase tracking-widest mb-1.5">{cat}</p>
                            <div className="space-y-1.5">
                              {sortedEqs.map(eq => {
                                const sel           = selected.includes(eq.id)
                                const isMaintenance = eq.status === '维护中'
                                const isInUse       = eq.status === '使用中'
                                return (
                                  <button key={eq.id}
                                    onClick={() => !isMaintenance && toggleEquip(eq.id)}
                                    disabled={isMaintenance}
                                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded border transition-all duration-150 text-left"
                                    style={{
                                      ...(isMaintenance
                                        ? { borderColor: 'rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.01)', opacity: 0.4, cursor: 'default' }
                                        : sel
                                          ? { borderColor: '#e21b1b', background: 'rgba(226,27,27,0.08)' }
                                          : { borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)' }
                                      ),
                                    }}>
                                    <div className="w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all duration-150"
                                      style={{
                                        borderColor: isMaintenance ? 'rgba(255,255,255,0.1)' : sel ? '#e21b1b' : 'rgba(255,255,255,0.2)',
                                        background:  isMaintenance ? 'transparent' : sel ? '#e21b1b' : 'transparent',
                                      }}>
                                      {sel && !isMaintenance && (
                                        <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round">
                                          <polyline points="20 6 9 17 4 12" />
                                        </svg>
                                      )}
                                    </div>
                                    <span className={['font-body text-body-sm flex-1 truncate', sel && !isMaintenance ? 'text-on-surface' : 'text-on-surface-variant'].join(' ')}>
                                      {eq.brand && eq.brand !== '—' ? `${eq.brand} ` : ''}{eq.name}
                                    </span>
                                    {isInUse && (
                                      <span className="text-[10px] font-body px-1.5 py-0.5 rounded flex-shrink-0"
                                        style={{ color: '#fb923c', background: 'rgba(251,146,60,0.12)', border: '1px solid rgba(251,146,60,0.25)' }}>
                                        使用中
                                      </span>
                                    )}
                                    {isMaintenance && (
                                      <span className="text-[10px] font-body px-1.5 py-0.5 rounded flex-shrink-0"
                                        style={{ color: '#facc15', background: 'rgba(250,204,21,0.12)', border: '1px solid rgba(250,204,21,0.25)' }}>
                                        维护中
                                      </span>
                                    )}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>

                  <div className="flex justify-between items-center mt-1">
                    <span className="font-body text-label-caps text-outline">已选 {selected.length} 件</span>
                    <motion.button whileTap={{ scale: 0.97 }} onClick={submit}
                      className="px-6 py-2.5 rounded bg-primary-container text-on-primary-container font-body font-semibold text-body-sm">
                      创建
                    </motion.button>
                  </div>
                </div>
              )}

            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  )
}

/* ── Main ── */
export default function Pack() {
  const [packs, setPacks]           = useState([])
  const [equipmentList, setEquipmentList] = useState([])
  const [sheetOpen, setSheetOpen]   = useState(false)
  const [detail, setDetail]         = useState(null)

  useEffect(() => {
    getAllPacks().then(rows => {
      rows.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
      setPacks(rows)
    }).catch(console.error)
    getAllEquipment().then(rows => {
      rows.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
      setEquipmentList(rows)
    }).catch(console.error)
  }, [])

  const equipmentMap = new Map(equipmentList.map(eq => [eq.id, eq]))

  async function handleAdd(pack) {
    await addPackDB(pack).catch(console.error)
    setPacks(prev => [pack, ...prev])
  }

  async function handleDelete(id) {
    await deletePackDB(id).catch(console.error)
    setPacks(prev => prev.filter(p => p.id !== id))
    if (detail?.id === id) setDetail(null)
  }

  async function handleToggle(packId, equipmentId) {
    await toggleItemPacked(packId, equipmentId).catch(console.error)
    setPacks(prev => prev.map(p => {
      if (p.id !== packId) return p
      const updated = {
        ...p,
        items: p.items.map(i => i.equipmentId === equipmentId ? { ...i, packed: !i.packed } : i),
      }
      if (detail?.id === packId) setDetail(updated)
      return updated
    }))
  }

  const totalPacked = packs.reduce((acc, p) => acc + p.items.filter(i => i.packed).length, 0)
  const totalItems  = packs.reduce((acc, p) => acc + p.items.length, 0)

  return (
    <div className="flex flex-col h-full relative">
      <div className="flex-shrink-0 px-5 pt-12 pb-4 bg-surface">
        <h1 className="font-display text-display-lg text-on-surface mb-2" style={{ letterSpacing: '-0.02em' }}>打包清单</h1>
        <div style={{ width: 24, height: 1, background: '#e21b1b', marginBottom: 8 }} />
        {totalItems > 0 && (
          <p className="font-body text-body-sm text-outline">
            {packs.length} 份清单 · {totalPacked}/{totalItems} 件已装
          </p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-3 pb-24 space-y-3">
        <AnimatePresence mode="popLayout">
          {packs.length === 0 ? (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center pt-20 gap-3 text-outline">
              <BackpackIcon />
              <p className="font-body text-body-sm">暂无清单，点击 + 新建</p>
            </motion.div>
          ) : (
            packs.map(pack => (
              <motion.div key={pack.id} layout
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.18 }}>
                <PackCard
                  pack={pack}
                  equipmentMap={equipmentMap}
                  onOpen={() => setDetail(pack)}
                  onDelete={handleDelete}
                />
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {createPortal(
        <motion.button
          whileTap={{ scale: 0.90 }} whileHover={{ scale: 1.06 }}
          onClick={() => setSheetOpen(true)}
          style={{ position: 'fixed', right: 24, bottom: 100, zIndex: 9997, boxShadow: '0 0 20px rgba(226,27,27,0.35), 0 4px 12px rgba(0,0,0,0.5)' }}
          className="w-14 h-14 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center"
          aria-label="新建清单"
        >
          <PlusIcon />
        </motion.button>,
        document.body
      )}

      <AddPackSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onAdd={handleAdd}
        equipmentList={equipmentList}
      />
      <PackDetail
        pack={detail}
        equipmentMap={equipmentMap}
        onClose={() => setDetail(null)}
        onToggle={handleToggle}
      />
    </div>
  )
}
