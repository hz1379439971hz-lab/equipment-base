import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Card from '../components/Card'
import Chip from '../components/Chip'
import {
  getAllTasks,
  addTask as addTaskDB,
  updateTask,
  deleteTask as deleteTaskDB,
  toggleTaskComplete,
} from '../db/index.js'

/* ── helpers ── */
const WEEKDAYS     = ['日', '一', '二', '三', '四', '五', '六']
const WEEKDAY_HDRS = ['日', '一', '二', '三', '四', '五', '六']
const MONTHS       = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月']

function toKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}
function formatSelected(key) {
  const [y, m, d] = key.split('-').map(Number)
  const wd = WEEKDAYS[new Date(y, m - 1, d).getDay()]
  return `${y}年${m}月${d}日 周${wd}`
}

const TODAY_KEY = toKey(new Date())

const PRIORITY = {
  high:   { label: '高', color: '#e21b1b' },
  medium: { label: '中', color: '#ff5625' },
  low:    { label: '低', color: '#5d5d5d' },
}

/* ── icons ── */
function ChevronLeft() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  )
}
function ChevronRight() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
function PlusIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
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
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  )
}
function EditIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  )
}
function LocationPinIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
      <circle cx="12" cy="9" r="2.5"/>
    </svg>
  )
}

/* ── TaskCard ── */
function TaskCard({ task, onToggle, onDelete, onEdit }) {
  const pri = PRIORITY[task.priority] ?? PRIORITY.medium

  return (
    <Card>
      <div className="flex items-start gap-3">
        {/* 优先级竖线 */}
        <div className="w-1 self-stretch rounded-full flex-shrink-0"
          style={{ backgroundColor: pri.color, minHeight: 48 }} />

        {/* 内容 */}
        <div className="flex-1 min-w-0">
          <p className={[
            'font-display text-headline-md leading-tight mb-1.5',
            task.completed ? 'line-through text-outline' : 'text-on-surface',
          ].join(' ')}>{task.title}</p>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-body text-label-caps text-outline">{task.time}</span>
            <span className="font-body text-label-caps px-1.5 py-0.5 rounded"
              style={{ color: pri.color, background: pri.color + '1a', fontSize: 11, letterSpacing: '0.06em' }}>
              {pri.label}优先
            </span>
          </div>

          {task.location && (
            <motion.div
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                const q = encodeURIComponent(task.location)
                const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent)
                if (isIOS) {
                  window.open(`maps://maps.apple.com/?q=${q}`)
                } else {
                  window.open(`https://maps.apple.com/?q=${q}`)
                }
              }}
              className="flex items-center gap-1.5 mt-1 cursor-pointer w-fit"
            >
              <span className="text-on-surface-variant flex-shrink-0"><LocationPinIcon /></span>
              <span className="font-body text-label-caps text-on-surface-variant leading-tight truncate">{task.location}</span>
            </motion.div>
          )}
        </div>

        {/* 右侧操作 */}
        <div className="flex flex-col items-center gap-2 flex-shrink-0">
          {/* 完成圆圈 */}
          <motion.button whileTap={{ scale: 0.85 }} onClick={() => onToggle(task.id)} aria-label="切换完成状态">
            <motion.div
              animate={{
                backgroundColor: task.completed ? '#e21b1b' : 'transparent',
                borderColor:     task.completed ? '#e21b1b' : 'rgba(255,255,255,0.25)',
              }}
              transition={{ duration: 0.15 }}
              className="w-6 h-6 rounded-full border-2 flex items-center justify-center"
            >
              {task.completed && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </motion.div>
          </motion.button>

          {/* 编辑 */}
          <button
            onClick={() => onEdit(task)}
            className="text-outline hover:text-on-surface transition-colors duration-150"
            aria-label="编辑任务"
          >
            <EditIcon />
          </button>

          {/* 删除 */}
          <button
            onClick={() => onDelete(task.id)}
            className="text-outline hover:text-error transition-colors duration-150"
            aria-label="删除任务"
          >
            <TrashIcon />
          </button>
        </div>
      </div>
    </Card>
  )
}

/* ── DatePickerSheet ── */
function DatePickerSheet({ open, onClose, selected, onSelect, taskDates }) {
  const [viewYear,  setViewYear]  = useState(() => Number(selected.split('-')[0]))
  const [viewMonth, setViewMonth] = useState(() => Number(selected.split('-')[1]) - 1)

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

  function handleDay(num) {
    if (!num) return
    const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(num).padStart(2, '0')}`
    onSelect(key)
    onClose()
  }

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="bd"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
          />
          <motion.div key="picker"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            style={{
              position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 9999,
              borderRadius: '20px 20px 0 0',
              background: 'rgba(22,22,22,0.98)',
              backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)',
              borderTop: '1px solid rgba(255,255,255,0.08)',
              display: 'flex', flexDirection: 'column',
              paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
            }}
          >
            <div className="flex justify-center pt-3 pb-2 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            <div className="flex items-center justify-between px-6 py-3 flex-shrink-0">
              <button onClick={prevMonth} className="w-9 h-9 flex items-center justify-center rounded-lg text-outline hover:text-on-surface hover:bg-white/5 transition-colors duration-150">
                <ChevronLeft />
              </button>
              <span className="font-display text-headline-md text-on-surface">{viewYear}年 {MONTHS[viewMonth]}</span>
              <button onClick={nextMonth} className="w-9 h-9 flex items-center justify-center rounded-lg text-outline hover:text-on-surface hover:bg-white/5 transition-colors duration-150">
                <ChevronRight />
              </button>
            </div>

            <div className="grid grid-cols-7 px-4 mb-1 flex-shrink-0">
              {WEEKDAY_HDRS.map(w => (
                <div key={w} className="flex items-center justify-center py-1">
                  <span className="font-body text-label-caps text-outline">{w}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 px-4 pb-2 flex-shrink-0">
              {cells.map((num, i) => {
                if (!num) return <div key={`e-${i}`} />
                const key     = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(num).padStart(2, '0')}`
                const isSel   = key === selected
                const isToday = key === TODAY_KEY
                const hasTask = taskDates.has(key)
                return (
                  <motion.button key={key} whileTap={{ scale: 0.88 }} onClick={() => handleDay(num)}
                    className="flex flex-col items-center justify-center py-1 relative" style={{ minHeight: 48 }}>
                    <span className="font-display font-semibold text-[17px] leading-none flex items-center justify-center rounded-full transition-colors duration-150"
                      style={{ width: 36, height: 36, background: isSel ? '#e21b1b' : 'transparent', color: isSel ? '#fff' : isToday ? '#e21b1b' : '#e5e2e1' }}>
                      {num}
                    </span>
                    {isToday && !isSel && <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full" style={{ background: '#e21b1b' }} />}
                    {hasTask && !isToday && !isSel && <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-white/50" />}
                    {hasTask && isSel && <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-white/60" />}
                  </motion.button>
                )
              })}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  )
}

/* ── time helpers ── */
function roundTo15(date) {
  const m = Math.round(date.getMinutes() / 15) * 15
  const h = m === 60 ? date.getHours() + 1 : date.getHours()
  return `${String(h % 24).padStart(2, '0')}:${String(m === 60 ? 0 : m).padStart(2, '0')}`
}
function snapMinute(timeStr) {
  const [h, m] = timeStr.split(':').map(Number)
  const snapped = Math.round(m / 15) * 15
  const newH = snapped === 60 ? h + 1 : h
  const newM = snapped === 60 ? 0 : snapped
  return `${String(newH % 24).padStart(2, '0')}:${String(newM).padStart(2, '0')}`
}

/* ── WheelPicker ── */
const ITEM_H = 40
function WheelPicker({ items, value, onChange, width = 64 }) {
  const ref       = useRef(null)
  const timerRef  = useRef(null)
  const scrolling = useRef(false)

  useEffect(() => {
    const idx = items.indexOf(value)
    if (ref.current && idx >= 0) ref.current.scrollTop = idx * ITEM_H
  }, [])

  useEffect(() => {
    const idx = items.indexOf(value)
    if (ref.current && idx >= 0 && !scrolling.current)
      ref.current.scrollTop = idx * ITEM_H
  }, [value, items])

  useEffect(() => () => clearTimeout(timerRef.current), [])

  function handleScroll() {
    scrolling.current = true
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      scrolling.current = false
      if (!ref.current) return
      const idx = Math.max(0, Math.min(items.length - 1, Math.round(ref.current.scrollTop / ITEM_H)))
      onChange(items[idx])
    }, 120)
  }

  return (
    <div style={{
      position: 'relative', width, height: ITEM_H * 3, overflow: 'hidden',
      maskImage: 'linear-gradient(to bottom, transparent, black 28%, black 72%, transparent)',
      WebkitMaskImage: 'linear-gradient(to bottom, transparent, black 28%, black 72%, transparent)',
    }}>
      <div style={{
        position: 'absolute', top: ITEM_H, left: 0, right: 0, height: ITEM_H,
        borderTop: '1px solid rgba(255,255,255,0.12)', borderBottom: '1px solid rgba(255,255,255,0.12)',
        background: 'rgba(255,255,255,0.05)', pointerEvents: 'none', zIndex: 2,
      }} />
      <div ref={ref} onScroll={handleScroll} style={{
        height: '100%', overflowY: 'scroll', scrollSnapType: 'y mandatory',
        paddingTop: ITEM_H, paddingBottom: ITEM_H, scrollbarWidth: 'none', msOverflowStyle: 'none',
      }}>
        {items.map(item => (
          <div key={item} style={{ height: ITEM_H, scrollSnapAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{
              fontFamily: '"Space Grotesk", sans-serif', fontWeight: 600, fontSize: 20,
              color: item === value ? '#e5e2e1' : 'rgba(255,255,255,0.22)',
              transition: 'color 0.1s',
            }}>{item}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── FormTimePicker ── */
const HOURS   = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTES = ['00', '15', '30', '45']

function FormTimePicker({ value, onChange }) {
  const [h, m] = value.split(':')
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '0 16px' }}>
      <WheelPicker items={HOURS}   value={h} onChange={newH => onChange(`${newH}:${m}`)} width={64} />
      <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: 22, fontWeight: 700, fontFamily: '"Space Grotesk",sans-serif', flexShrink: 0, lineHeight: 1 }}>:</span>
      <WheelPicker items={MINUTES} value={m} onChange={newM => onChange(`${h}:${newM}`)} width={64} />
    </div>
  )
}

/* ── FormDatePicker ── */
function FormDatePicker({ value, onChange }) {
  const [open,      setOpen]      = useState(false)
  const [viewYear,  setViewYear]  = useState(() => Number(value.split('-')[0]))
  const [viewMonth, setViewMonth] = useState(() => Number(value.split('-')[1]) - 1)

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

  function handleDay(num) {
    if (!num) return
    const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(num).padStart(2, '0')}`
    onChange(key)
    setOpen(false)
  }

  const [y, mo, d] = value.split('-').map(Number)
  const displayStr = `${y}年${mo}月${d}日 周${WEEKDAYS[new Date(y, mo - 1, d).getDay()]}`

  return (
    <div>
      <motion.button whileTap={{ scale: 0.98 }} onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-3 py-2.5 text-body-sm font-body text-on-surface hover:border-white/20 transition-colors"
        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}>
        <span>{displayStr}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }} className="text-outline">
          <ChevronDown />
        </motion.span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div key="cal"
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden">
            <div className="mt-2 rounded-lg overflow-hidden"
              style={{ border: '1px solid rgba(255,255,255,0.1)', background: '#1c1b1b' }}>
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
                  const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(num).padStart(2, '0')}`
                  const isSel   = key === value
                  const isToday = key === TODAY_KEY
                  return (
                    <motion.button key={key} whileTap={{ scale: 0.88 }} onClick={() => handleDay(num)}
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
    </div>
  )
}

/* ── AddTaskSheet ── */
function AddTaskSheet({ open, onClose, onAdd, onEdit, editing = null, selectedDate }) {
  const emptyForm = () => editing ? {
    title:    editing.title,
    date:     editing.date,
    time:     snapMinute(editing.time),
    priority: editing.priority,
    location: editing.location ?? '',
  } : {
    title:    '',
    date:     selectedDate,
    time:     roundTo15(new Date()),
    priority: 'medium',
    location: '',
  }
  const [form, setForm] = useState(emptyForm)

  useEffect(() => { if (open) setForm(emptyForm()) }, [open, selectedDate])

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function submit() {
    if (!form.title.trim()) return
    if (editing) {
      onEdit?.({ ...editing, title: form.title.trim(), date: form.date, time: form.time, priority: form.priority, location: form.location.trim() })
    } else {
      onAdd({
        id:        Date.now(),
        title:     form.title.trim(),
        date:      form.date,
        time:      form.time,
        priority:  form.priority,
        location:  form.location.trim(),
        completed: false,
        createdAt: new Date().toISOString(),
      })
    }
    onClose()
  }

  const field = 'w-full bg-white/5 border border-white/10 rounded px-3 py-2.5 text-body-sm font-body text-on-surface outline-none focus:border-white/30 transition-colors duration-150 placeholder:text-outline'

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
              height: '80vh', borderRadius: '16px 16px 0 0',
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
              <h2 className="font-display text-headline-md text-on-surface">{editing ? '编辑任务' : '添加任务'}</h2>
              <button onClick={onClose} className="text-outline hover:text-on-surface transition-colors"><CloseIcon /></button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 pb-10">
              <div className="flex flex-col gap-3">
                <input className={field} placeholder="任务名称 *" value={form.title}
                  onChange={e => set('title', e.target.value)} />

                <FormDatePicker value={form.date} onChange={v => set('date', v)} />

                <FormTimePicker value={form.time} onChange={v => set('time', v)} />

                {/* 优先级 */}
                <div className="flex gap-2">
                  {Object.entries(PRIORITY).map(([key, { label, color }]) => (
                    <button key={key} onClick={() => set('priority', key)}
                      className="flex-1 py-2 rounded border text-body-sm font-body font-medium transition-all duration-150"
                      style={form.priority === key
                        ? { borderColor: color, background: color + '22', color }
                        : { borderColor: 'rgba(255,255,255,0.1)', color: '#ae8883', background: '#2a2a2a' }
                      }>
                      {label}优先
                    </button>
                  ))}
                </div>

                <input className={field} placeholder="拍摄地址（选填）" value={form.location}
                  onChange={e => set('location', e.target.value)} />

                <div className="flex justify-end mt-1">
                  <motion.button whileTap={{ scale: 0.97 }} onClick={submit}
                    className="px-6 py-2.5 rounded bg-primary-container text-on-primary-container font-body font-semibold text-body-sm">
                    {editing ? '保存' : '添加'}
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  )
}

/* ── Main ── */
export default function Planner() {
  const [selected,    setSelected]    = useState(TODAY_KEY)
  const [tasks,       setTasks]       = useState([])
  const [pickerOpen,  setPickerOpen]  = useState(false)
  const [sheetOpen,   setSheetOpen]   = useState(false)
  const [editingTask, setEditingTask] = useState(null)

  /* 初始化：从 DB 加载任务 */
  useEffect(() => {
    getAllTasks().then(rows =>
      setTasks(rows.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)))
    ).catch(console.error)
  }, [])

  const taskDates = new Set(tasks.map(t => t.date))
  const dayTasks  = tasks.filter(t => t.date === selected)

  async function handleAdd(task) {
    await addTaskDB(task).catch(console.error)
    setTasks(prev => [...prev, task].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)))
  }

  async function handleToggle(id) {
    await toggleTaskComplete(id).catch(console.error)
    setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t))
  }

  async function handleDelete(id) {
    await deleteTaskDB(id).catch(console.error)
    setTasks(prev => prev.filter(t => t.id !== id))
  }

  async function handleEdit(task) {
    await updateTask(task.id, {
      title: task.title, equipment: task.equipment,
      date: task.date, time: task.time, priority: task.priority, location: task.location,
    }).catch(console.error)
    setTasks(prev =>
      prev.map(t => t.id === task.id ? { ...t, ...task } : t)
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* ── 顶部 ── */}
      <div className="flex-shrink-0 px-5 pt-12 pb-4 bg-surface">
        <h1 className="font-display text-display-lg text-on-surface mb-2" style={{ letterSpacing: '-0.02em' }}>计划</h1>
        <div style={{ width: 24, height: 1, background: '#e21b1b', marginBottom: 16 }} />

        {/* 日期选择触发行 */}
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={() => setPickerOpen(true)}
          className="flex items-center justify-between w-full bg-surface-container-low border border-white/10 rounded-xl px-4 py-3.5 group transition-colors duration-150 hover:border-white/20"
        >
          <span className="font-display text-headline-md text-on-surface">{formatSelected(selected)}</span>
          <motion.span
            animate={{ rotate: pickerOpen ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            className="text-outline group-hover:text-on-surface transition-colors duration-150 flex-shrink-0"
          >
            <ChevronDown />
          </motion.span>
        </motion.button>
      </div>

      {/* ── 任务列表 ── */}
      <div className="flex-1 overflow-y-auto px-5 pt-4 pb-28 space-y-3">
        <AnimatePresence mode="popLayout">
          {dayTasks.length === 0 ? (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center pt-16 gap-2 text-outline">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
              </svg>
              <p className="font-body text-body-sm">当天暂无任务</p>
            </motion.div>
          ) : (
            dayTasks.map(task => (
              <motion.div key={task.id} layout
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.18 }}>
                <TaskCard
                  task={task}
                  onToggle={handleToggle}
                  onDelete={handleDelete}
                  onEdit={t => { setEditingTask(t); setSheetOpen(true) }}
                />
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* ── FAB ── */}
      {createPortal(
        <motion.button
          whileTap={{ scale: 0.90 }} whileHover={{ scale: 1.06 }}
          onClick={() => setSheetOpen(true)}
          style={{ position: 'fixed', right: 24, bottom: 100, zIndex: 9997, boxShadow: '0 0 20px rgba(226,27,27,0.35), 0 4px 12px rgba(0,0,0,0.5)' }}
          className="w-14 h-14 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center"
          aria-label="添加任务"
        >
          <PlusIcon />
        </motion.button>,
        document.body
      )}

      <DatePickerSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        selected={selected}
        onSelect={setSelected}
        taskDates={taskDates}
      />

      <AddTaskSheet
        open={sheetOpen}
        onClose={() => { setSheetOpen(false); setEditingTask(null) }}
        onAdd={handleAdd}
        onEdit={handleEdit}
        editing={editingTask}
        selectedDate={selected}
      />
    </div>
  )
}
