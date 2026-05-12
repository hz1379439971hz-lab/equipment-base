import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Card from '../components/Card'
import Chip from '../components/Chip'
import {
  getAllNotes,
  addNote    as addNoteDB,
  updateNote as updateNoteDB,
  deleteNote as deleteNoteDB,
  getAllEquipment,
} from '../db/index.js'

/* ── 分类配置 ── */
const CATEGORIES = [
  { label: '拍摄心得', color: 'red',    bg: 'rgba(226,27,27,0.12)',   text: '#e21b1b' },
  { label: '器材笔记', color: 'orange', bg: 'rgba(255,86,37,0.12)',   text: '#ff5625' },
  { label: '后期处理', color: 'blue',   bg: 'rgba(173,198,255,0.12)', text: '#adc6ff' },
  { label: '客户反馈', color: 'pink',   bg: 'rgba(255,181,160,0.12)', text: '#ffb5a0' },
]
const CAT_MAP = Object.fromEntries(CATEGORIES.map(c => [c.label, c]))

function dateStr(iso) { return iso ? iso.slice(0, 10) : '' }

/* ── icons ── */
function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  )
}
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
function EditIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  )
}
function NoteIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="9" y1="13" x2="15" y2="13" />
      <line x1="9" y1="17" x2="13" y2="17" />
    </svg>
  )
}

/* ── CategoryBadge ── */
function CategoryBadge({ category }) {
  const c = CAT_MAP[category] ?? { bg: 'rgba(255,255,255,0.08)', text: '#ae8883' }
  return (
    <span className="text-[11px] font-body font-semibold px-2 py-0.5 rounded"
      style={{ background: c.bg, color: c.text }}>
      {category}
    </span>
  )
}

/* ── NoteCard ── */
function NoteCard({ note, equipmentMap, onDelete, onOpen, onEdit }) {
  const eqNames = (note.relatedEquipment ?? [])
    .map(id => equipmentMap.get(id)?.name)
    .filter(Boolean)

  return (
    <Card onClick={onOpen}>
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="font-display text-headline-md text-on-surface leading-tight flex-1 min-w-0 truncate">
          {note.title}
        </h3>
        <div className="flex items-center gap-2 flex-shrink-0 mt-0.5">
          <button
            onClick={e => { e.stopPropagation(); onEdit(note) }}
            className="text-outline hover:text-on-surface transition-colors duration-150"
            aria-label="编辑"
          >
            <EditIcon />
          </button>
          <button
            onClick={e => { e.stopPropagation(); onDelete(note.id) }}
            className="text-outline hover:text-error transition-colors duration-150"
            aria-label="删除"
          >
            <TrashIcon />
          </button>
        </div>
      </div>

      <p className="font-body text-body-sm text-on-surface-variant line-clamp-2 mb-3 leading-relaxed">
        {note.content}
      </p>

      {eqNames.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {eqNames.map(n => <Chip key={n} label={n} />)}
        </div>
      )}

      <div className="flex items-center justify-between">
        <CategoryBadge category={note.category} />
        <span className="font-body text-label-caps text-outline">{dateStr(note.createdAt)}</span>
      </div>
    </Card>
  )
}

/* ── NoteDetail ── */
function NoteDetail({ note, equipmentMap, onClose, onEdit }) {
  const eqNames = note
    ? (note.relatedEquipment ?? []).map(id => equipmentMap.get(id)?.name).filter(Boolean)
    : []

  return createPortal(
    <AnimatePresence>
      {note && (
        <>
          <motion.div key="bd"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
          />
          <motion.div key="detail"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            style={{
              position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 9999,
              maxHeight: '85vh', borderRadius: '16px 16px 0 0',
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
              <CategoryBadge category={note.category} />
              <div className="flex items-center gap-3">
                <button onClick={() => { onClose(); onEdit(note) }}
                  className="text-outline hover:text-on-surface transition-colors" aria-label="编辑">
                  <EditIcon size={16} />
                </button>
                <button onClick={onClose} className="text-outline hover:text-on-surface transition-colors"><CloseIcon /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-5 pb-12">
              <h2 className="font-display text-display-lg text-on-surface mb-1" style={{ letterSpacing: '-0.02em' }}>{note.title}</h2>
              <p className="font-body text-label-caps text-outline mb-4">{dateStr(note.createdAt)}</p>
              {eqNames.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-5">
                  {eqNames.map(n => <Chip key={n} label={n} />)}
                </div>
              )}
              <p className="font-body text-body-lg text-on-surface-variant leading-relaxed whitespace-pre-wrap">{note.content}</p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  )
}

/* ── AddNoteSheet ── */
function AddNoteSheet({ open, onClose, onAdd, onEdit, editing = null, equipmentList }) {
  const emptyForm = () => editing ? {
    title:            editing.title,
    content:          editing.content,
    category:         editing.category,
    color:            editing.color || CATEGORIES[0].color,
    relatedEquipment: editing.relatedEquipment ?? [],
  } : {
    title:            '',
    content:          '',
    category:         CATEGORIES[0].label,
    color:            CATEGORIES[0].color,
    relatedEquipment: [],
  }
  const [form, setForm] = useState(emptyForm)

  useEffect(() => { if (open) setForm(emptyForm()) }, [open])

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function setCategory(cat) {
    const c = CAT_MAP[cat]
    setForm(f => ({ ...f, category: cat, color: c?.color ?? 'red' }))
  }

  function toggleEquip(id) {
    setForm(f => ({
      ...f,
      relatedEquipment: f.relatedEquipment.includes(id)
        ? f.relatedEquipment.filter(x => x !== id)
        : [...f.relatedEquipment, id],
    }))
  }

  function submit() {
    if (!form.title.trim() || !form.content.trim()) return
    if (editing) {
      onEdit?.({ ...editing, title: form.title.trim(), content: form.content.trim(),
        category: form.category, color: form.color, relatedEquipment: form.relatedEquipment })
    } else {
      onAdd({
        id:               Date.now(),
        title:            form.title.trim(),
        content:          form.content.trim(),
        category:         form.category,
        color:            form.color,
        relatedEquipment: form.relatedEquipment,
        createdAt:        new Date().toISOString(),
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
              height: '90vh', borderRadius: '16px 16px 0 0',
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
              <h2 className="font-display text-headline-md text-on-surface">{editing ? '编辑笔记' : '新建笔记'}</h2>
              <button onClick={onClose} className="text-outline hover:text-on-surface transition-colors"><CloseIcon /></button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 pb-10">
              <div className="flex flex-col gap-3">
                {/* 标题 */}
                <input className={field} placeholder="标题 *" value={form.title}
                  onChange={e => set('title', e.target.value)} />

                {/* 正文 */}
                <textarea className={field + ' resize-none'} placeholder="内容 *" rows={7}
                  value={form.content} onChange={e => set('content', e.target.value)} />

                {/* 分类 */}
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map(cat => {
                    const active = form.category === cat.label
                    return (
                      <button key={cat.label} onClick={() => setCategory(cat.label)}
                        className="px-3 py-1.5 rounded border text-body-sm font-body font-medium transition-all duration-150"
                        style={active
                          ? { borderColor: cat.text, background: cat.bg, color: cat.text }
                          : { borderColor: 'rgba(255,255,255,0.1)', color: '#ae8883', background: '#2a2a2a' }
                        }>
                        {cat.label}
                      </button>
                    )
                  })}
                </div>

                {/* 关联器材 */}
                {equipmentList.length > 0 && (
                  <div>
                    <p className="font-body text-label-caps text-outline uppercase tracking-widest mb-2">关联器材</p>
                    <div className="flex flex-wrap gap-2">
                      {equipmentList.map(eq => {
                        const sel = form.relatedEquipment.includes(eq.id)
                        return (
                          <button key={eq.id} onClick={() => toggleEquip(eq.id)}
                            className="px-3 py-1.5 rounded border text-body-sm font-body transition-all duration-150"
                            style={sel
                              ? { borderColor: '#e21b1b', background: 'rgba(226,27,27,0.08)', color: '#e5e2e1' }
                              : { borderColor: 'rgba(255,255,255,0.08)', color: '#ae8883', background: '#2a2a2a' }
                            }>
                            {eq.brand !== '—' ? `${eq.brand} ` : ''}{eq.name}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                <div className="flex justify-end mt-1">
                  <motion.button whileTap={{ scale: 0.97 }} onClick={submit}
                    className="px-6 py-2.5 rounded bg-primary-container text-on-primary-container font-body font-semibold text-body-sm">
                    {editing ? '更新' : '保存'}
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
export default function Notes() {
  const [notes,        setNotes]        = useState([])
  const [equipmentList, setEquipmentList] = useState([])
  const [query,        setQuery]        = useState('')
  const [focused,      setFocused]      = useState(false)
  const [sheetOpen,    setSheetOpen]    = useState(false)
  const [detailNote,   setDetailNote]   = useState(null)
  const [editingNote,  setEditingNote]  = useState(null)

  /* 初始化 */
  useEffect(() => {
    getAllNotes()
      .then(rows => setNotes(rows.sort((a, b) => b.createdAt?.localeCompare(a.createdAt ?? '') ?? 0)))
      .catch(console.error)
    getAllEquipment().then(setEquipmentList).catch(console.error)
  }, [])

  const equipmentMap = new Map(equipmentList.map(eq => [eq.id, eq]))

  async function handleAdd(note) {
    await addNoteDB(note).catch(console.error)
    setNotes(prev => [note, ...prev])
  }

  async function handleDelete(id) {
    await deleteNoteDB(id).catch(console.error)
    setNotes(prev => prev.filter(n => n.id !== id))
    if (detailNote?.id === id) setDetailNote(null)
  }

  async function handleEdit(note) {
    await updateNoteDB(note.id, {
      title: note.title, content: note.content,
      category: note.category, color: note.color, relatedEquipment: note.relatedEquipment,
    }).catch(console.error)
    setNotes(prev => prev.map(n => n.id === note.id ? { ...n, ...note } : n))
  }

  /* 实时过滤：标题 + 正文 + 分类 */
  const filtered = query.trim()
    ? notes.filter(n =>
        n.title.toLowerCase().includes(query.toLowerCase()) ||
        n.content.toLowerCase().includes(query.toLowerCase()) ||
        (n.category ?? '').includes(query)
      )
    : notes

  return (
    <div className="flex flex-col h-full relative">
      {/* 顶部 */}
      <div className="flex-shrink-0 px-5 pt-12 pb-4 bg-surface">
        <h1 className="font-display text-display-lg text-on-surface mb-2" style={{ letterSpacing: '-0.02em' }}>笔记</h1>
        <div style={{ width: 24, height: 1, background: '#e21b1b', marginBottom: 16 }} />

        <div className="relative mb-1">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-outline pointer-events-none"><SearchIcon /></span>
          <input
            type="text" placeholder="搜索笔记..."
            value={query} onChange={e => setQuery(e.target.value)}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            className="w-full bg-surface-container text-on-surface font-body text-body-sm placeholder:text-outline rounded pl-10 pr-4 py-3 outline-none border-b-2 transition-colors duration-200"
            style={{ borderBottomColor: focused ? '#FF5625' : 'transparent' }}
          />
        </div>
      </div>

      {/* 笔记列表 */}
      <div className="flex-1 overflow-y-auto px-5 py-3 pb-24 space-y-3">
        <AnimatePresence mode="popLayout">
          {filtered.length === 0 ? (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center pt-20 gap-3 text-outline">
              <NoteIcon />
              <p className="font-body text-body-sm">{query ? '无匹配结果' : '暂无笔记，点击 + 新建'}</p>
            </motion.div>
          ) : (
            filtered.map(note => (
              <motion.div key={note.id} layout
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.18 }}>
                <NoteCard
                  note={note}
                  equipmentMap={equipmentMap}
                  onDelete={handleDelete}
                  onOpen={() => setDetailNote(note)}
                  onEdit={n => { setEditingNote(n); setSheetOpen(true) }}
                />
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* FAB */}
      {createPortal(
        <motion.button
          whileTap={{ scale: 0.90 }} whileHover={{ scale: 1.06 }}
          onClick={() => setSheetOpen(true)}
          style={{ position: 'fixed', right: 24, bottom: 100, zIndex: 9997, boxShadow: '0 0 20px rgba(226,27,27,0.35), 0 4px 12px rgba(0,0,0,0.5)' }}
          className="w-14 h-14 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center"
          aria-label="新建笔记"
        >
          <PlusIcon />
        </motion.button>,
        document.body
      )}

      <AddNoteSheet
        open={sheetOpen}
        onClose={() => { setSheetOpen(false); setEditingNote(null) }}
        onAdd={handleAdd}
        onEdit={handleEdit}
        editing={editingNote}
        equipmentList={equipmentList}
      />
      <NoteDetail
        note={detailNote}
        equipmentMap={equipmentMap}
        onClose={() => setDetailNote(null)}
        onEdit={n => { setDetailNote(null); setEditingNote(n); setSheetOpen(true) }}
      />
    </div>
  )
}
