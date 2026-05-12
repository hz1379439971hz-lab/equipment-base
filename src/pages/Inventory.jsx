import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Card from '../components/Card'
import Chip from '../components/Chip'
import { getAllEquipment, addEquipment, updateEquipment, deleteEquipment } from '../db/index.js'

const DEFAULT_FILTERS = ['全部器材', '相机', '镜头', '灯光', '配件']

const STATUS_CONFIG = {
  '可用':   { dot: '#4ade80' },
  '使用中': { dot: '#fb923c' },
  '维护中': { dot: '#facc15' },
}

const BRANDS = ['Leica', 'Sony', 'Nikon', 'Canon', 'Fujifilm', 'Hasselblad', 'Profoto', '其他']

const PRESETS = {
  '相机': [
    { name: 'Leica M11',        brand: 'Leica',    specs: ['60MP', '全画幅', 'M卡口'] },
    { name: 'Leica Q3',         brand: 'Leica',    specs: ['60MP', '全画幅', '定焦'] },
    { name: 'Sony A7R V',       brand: 'Sony',     specs: ['61MP', '全画幅', 'E卡口'] },
    { name: 'Sony A7 IV',       brand: 'Sony',     specs: ['33MP', '全画幅', 'E卡口'] },
    { name: 'Nikon Z8',         brand: 'Nikon',    specs: ['45MP', '全画幅', 'Z卡口'] },
    { name: 'Canon R5',         brand: 'Canon',    specs: ['45MP', '全画幅', 'RF卡口'] },
    { name: 'Fujifilm GFX100S', brand: 'Fujifilm', specs: ['102MP', '中画幅', 'GFX卡口'] },
    { name: '自定义输入' },
  ],
  '镜头': [
    { name: 'Summilux-M 35mm f/1.4', brand: 'Leica', specs: ['定焦', 'f/1.4', '35mm'] },
    { name: 'Summicron-M 50mm f/2',  brand: 'Leica', specs: ['定焦', 'f/2',   '50mm'] },
    { name: 'Sony FE 85mm f/1.4',    brand: 'Sony',  specs: ['定焦', 'f/1.4', '85mm'] },
    { name: 'Sony FE 24-70mm f/2.8', brand: 'Sony',  specs: ['变焦', 'f/2.8', '24-70mm'] },
    { name: 'Canon RF 50mm f/1.2',   brand: 'Canon', specs: ['定焦', 'f/1.2', '50mm'] },
    { name: 'Nikon Z 50mm f/1.8',    brand: 'Nikon', specs: ['定焦', 'f/1.8', '50mm'] },
    { name: '自定义输入' },
  ],
  '灯光': [
    { name: 'Profoto B10',  brand: 'Profoto', specs: ['250Ws', '锂电池', '便携'] },
    { name: 'Profoto B10+', brand: 'Profoto', specs: ['500Ws', '锂电池', '便携'] },
    { name: 'Profoto A10',  brand: 'Profoto', specs: ['76Ws',  '锂电池', '机顶'] },
    { name: 'Profoto D2',   brand: 'Profoto', specs: ['500Ws', '棚灯', '高速同步'] },
    { name: '自定义输入' },
  ],
  '配件': [
    { name: 'ND滤镜',   brand: '其他', specs: ['ND64', '82mm'] },
    { name: '备用电池', brand: '其他', specs: ['原厂', '锂电池'] },
    { name: 'SD卡',     brand: '其他', specs: ['V90', '256GB'] },
    { name: '三脚架',   brand: '其他', specs: ['碳纤维', '快装板'] },
    { name: '反光板',   brand: '其他', specs: ['五合一', '110cm'] },
    { name: '自定义输入' },
  ],
}

/* ── icons ── */
function CategoryPlaceholder({ category }) {
  const a = 'rgba(255,255,255,0.22)'
  const b = 'rgba(255,255,255,0.09)'
  const f = 'rgba(255,255,255,0.03)'

  if (category === '镜头') return (
    <svg width="100%" height="100%" viewBox="0 0 320 160" fill="none" style={{ position: 'absolute', inset: 0 }}>
      <circle cx="160" cy="80" r="66" stroke={a} strokeWidth="1.2" fill={f} />
      <circle cx="160" cy="80" r="55" stroke={b} strokeWidth="1" fill={f} />
      <circle cx="160" cy="80" r="43" stroke={a} strokeWidth="1.2" fill={f} />
      <circle cx="160" cy="80" r="30" stroke={b} strokeWidth="1" fill="rgba(255,255,255,0.02)" />
      <circle cx="160" cy="80" r="17" stroke={a} strokeWidth="1.2" fill="rgba(255,255,255,0.04)" />
      <circle cx="160" cy="80" r="6"  fill="rgba(255,255,255,0.1)" />
      <circle cx="148" cy="68" r="4"  fill="rgba(255,255,255,0.06)" />
      {[0,30,60,90,120,150,180,210,240,270,300,330].map(deg => {
        const r = deg * Math.PI / 180
        return <line key={deg} x1={160+63*Math.cos(r)} y1={80+63*Math.sin(r)} x2={160+68*Math.cos(r)} y2={80+68*Math.sin(r)} stroke={b} strokeWidth="1" />
      })}
    </svg>
  )

  if (category === '灯光') return (
    <svg width="100%" height="100%" viewBox="0 0 320 160" fill="none" style={{ position: 'absolute', inset: 0 }}>
      <path d="M72 148 Q72 38 160 38 Q248 38 248 148" stroke={a} strokeWidth="1.2" fill={f} />
      <path d="M96 148 Q96 62 160 62 Q224 62 224 148" stroke={b} strokeWidth="1"  fill="rgba(255,255,255,0.02)" />
      <ellipse cx="160" cy="90" rx="28" ry="9" stroke={a} strokeWidth="1.2" fill="rgba(255,255,255,0.04)" />
      <circle  cx="160" cy="90" r="6"            fill="rgba(255,255,255,0.18)" />
      <circle  cx="160" cy="90" r="2"            fill="rgba(255,255,255,0.35)" />
      <rect x="118" y="148" width="84" height="7" rx="2" stroke={a} strokeWidth="1" fill={f} />
      <circle cx="236" cy="95" r="13" stroke={a} strokeWidth="1.2" fill={f} />
      <line   x1="236" y1="84" x2="236" y2="88"  stroke={a} strokeWidth="1" />
      <circle cx="236" cy="95" r="4"              fill="rgba(255,255,255,0.07)" />
      {[-35,-17,0,17,35].map((deg,i) => {
        const r = (deg-90)*Math.PI/180
        return <line key={i} x1={160+32*Math.cos(r)} y1={90+32*Math.sin(r)} x2={160+52*Math.cos(r)} y2={90+52*Math.sin(r)} stroke="rgba(255,255,255,0.04)" strokeWidth="2" />
      })}
    </svg>
  )

  if (category === '配件') return (
    <svg width="100%" height="100%" viewBox="0 0 320 160" fill="none" style={{ position: 'absolute', inset: 0 }}>
      <rect x="122" y="42" width="76" height="98" rx="5" stroke={a} strokeWidth="1.2" fill={f} />
      <rect x="134" y="30" width="52" height="16" rx="3" stroke={a} strokeWidth="1.2" fill={f} />
      <rect x="140" y="20" width="40" height="13" rx="2" stroke={a} strokeWidth="1.2" fill={f} />
      <rect x="133" y="66" width="54" height="30" rx="2" stroke={b} strokeWidth="1"  fill="rgba(255,255,255,0.02)" />
      <circle cx="160" cy="118" r="10" stroke={a} strokeWidth="1.2" fill={f} />
      <circle cx="160" cy="118" r="4"  fill="rgba(255,255,255,0.1)" />
      <line x1="152" y1="50" x2="168" y2="50" stroke={b} strokeWidth="0.75" />
    </svg>
  )

  return (
    <svg width="100%" height="100%" viewBox="0 0 320 160" fill="none" style={{ position: 'absolute', inset: 0 }}>
      <rect x="55" y="38" width="210" height="100" rx="8" stroke={a} strokeWidth="1.2" fill={f} />
      <rect x="68" y="26" width="95"  height="16"  rx="3" stroke={a} strokeWidth="1.2" fill={f} />
      <circle cx="128" cy="88" r="38" stroke={a} strokeWidth="1.2" fill="rgba(255,255,255,0.02)" />
      <circle cx="128" cy="88" r="28" stroke={b} strokeWidth="1"   fill={f} />
      <circle cx="128" cy="88" r="18" stroke={a} strokeWidth="1.2" fill="rgba(255,255,255,0.03)" />
      <circle cx="128" cy="88" r="7"  fill="rgba(255,255,255,0.07)" />
      <rect x="214" y="46" width="32" height="22" rx="2" stroke={a} strokeWidth="1.2" fill={f} />
      <circle cx="176" cy="29" r="5"  stroke={a} strokeWidth="1.2" fill="rgba(255,255,255,0.08)" />
      <circle cx="237" cy="29" r="9"  stroke={a} strokeWidth="1.2" fill={f} />
      <rect x="50"  y="54" width="8" height="16" rx="2" stroke={b} strokeWidth="1" fill="none" />
      <rect x="262" y="54" width="8" height="16" rx="2" stroke={b} strokeWidth="1" fill="none" />
      <line x1="178" y1="78" x2="252" y2="78" stroke={b} strokeWidth="0.75" />
    </svg>
  )
}
function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  )
}
function PlusIcon({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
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
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  )
}
function EditIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  )
}

/* ── FilterChip ── */
function FilterChip({ f, active, isDefault, onSelect, onRemove }) {
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}
      className="flex-shrink-0 flex items-center gap-1">
      <button
        onClick={() => onSelect(f)}
        className={[
          'px-3 py-1 rounded font-body text-body-sm font-medium transition-all duration-150 border',
          active
            ? 'border-primary-container text-on-primary-container bg-primary-container/10'
            : 'border-white/10 text-on-surface-variant bg-surface-container-high',
        ].join(' ')}
      >{f}</button>
      {!isDefault && (
        <button onClick={() => onRemove(f)} className="text-outline hover:text-on-surface transition-colors duration-150" aria-label={`删除 ${f}`}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </motion.div>
  )
}

/* ── StatusBadge ── */
function StatusBadge({ status }) {
  const dot = STATUS_CONFIG[status]?.dot ?? '#888880'
  return (
    <span
      className="inline-flex items-center gap-1"
      style={{
        background: 'rgba(20,20,20,0.75)',
        border: '1px solid rgba(255,255,255,0.08)',
        padding: '4px 7px',
        borderRadius: 4,
        color: 'rgba(220,220,220,0.75)',
        fontSize: 11,
        fontFamily: 'Inter,sans-serif',
        fontWeight: 500,
        letterSpacing: '0.03em',
        lineHeight: 1,
      }}
    >
      <span style={{ width: 4, height: 4, borderRadius: '50%', background: dot, flexShrink: 0, display: 'inline-block' }} />
      {status}
    </span>
  )
}

/* ── EquipmentCard ── */
function EquipmentCard({ item, onDelete, onImageUpdate, onEdit, onStatusChange }) {
  const fileRef  = useRef(null)
  const badgeRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuPos,  setMenuPos]  = useState({ top: 0, right: 0 })

  function handleImageChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => onImageUpdate(item.id, ev.target.result)
    reader.readAsDataURL(file)
  }

  function openMenu(e) {
    e.stopPropagation()
    const rect = badgeRef.current.getBoundingClientRect()
    setMenuPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right })
    setMenuOpen(true)
  }

  return (
    <Card>
      {/* 图片区（状态徽章叠在右上角） */}
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleImageChange} />
      <div
        onClick={() => !item.image && fileRef.current?.click()}
        className="w-full flex items-center justify-center mb-3 rounded overflow-hidden"
        style={{ height: 160, background: 'radial-gradient(circle at center, #2a2a2a, #1c1b1b)', position: 'relative', cursor: item.image ? 'default' : 'pointer' }}
      >
        {item.image
          ? <img src={item.image} alt={item.name} className="w-full h-full object-cover" onClick={e => { e.stopPropagation(); fileRef.current?.click() }} style={{ cursor: 'pointer' }} />
          : <>
              <CategoryPlaceholder category={item.category} />
              <span style={{ position: 'relative', zIndex: 1, fontSize: 11, fontFamily: 'Inter,sans-serif', color: 'rgba(255,255,255,0.22)', letterSpacing: '0.03em' }}>
                点击上传图片
              </span>
            </>
        }
        <motion.button
          ref={badgeRef}
          whileTap={{ scale: 0.93 }}
          onClick={openMenu}
          style={{ position: 'absolute', top: 8, right: 8 }}
          aria-label="切换状态"
        >
          <StatusBadge status={item.status} />
        </motion.button>
      </div>

      {/* 状态菜单 */}
      {createPortal(
        <AnimatePresence>
          {menuOpen && (
            <>
              <div style={{ position: 'fixed', inset: 0, zIndex: 10000 }} onClick={() => setMenuOpen(false)} />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -4 }}
                animate={{ opacity: 1, scale: 1,    y: 0  }}
                exit={{    opacity: 0, scale: 0.95, y: -4 }}
                transition={{ duration: 0.12, ease: 'easeOut' }}
                style={{
                  position: 'fixed', top: menuPos.top, right: menuPos.right, zIndex: 10001,
                  background: 'rgba(26,25,25,0.96)',
                  backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 10, overflow: 'hidden', minWidth: 112,
                }}
              >
                {Object.entries(STATUS_CONFIG).map(([s, { dot }]) => (
                  <button key={s}
                    onClick={() => { onStatusChange(item.id, s); setMenuOpen(false) }}
                    className="flex items-center gap-2.5 w-full px-3 py-2.5 text-left hover:bg-white/5 transition-colors duration-100"
                  >
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: dot, flexShrink: 0 }} />
                    <span className="font-body text-body-sm text-on-surface flex-1">{s}</span>
                    {item.status === s && (
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" className="text-on-surface">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </button>
                ))}
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-body text-label-caps text-outline uppercase tracking-widest mb-1">{item.brand && item.brand !== '—' ? item.brand : item.category}</p>
          <h3 className="font-jakarta font-medium text-on-surface leading-tight truncate"
            style={{ fontSize: '1.1rem', letterSpacing: '-0.02em' }}>
            {item.name}
          </h3>
          {item.subtitle && (
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5 mb-2 truncate">{item.subtitle}</p>
          )}
          <div className="flex flex-wrap gap-2 mt-2">
            {item.specs.map((s) => <Chip key={s} label={s} technical />)}
          </div>
        </div>
        <div className="flex flex-col items-center gap-2.5 flex-shrink-0 pt-1">
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(item) }}
            className="text-outline hover:text-on-surface transition-colors duration-150"
            aria-label="编辑"
          >
            <EditIcon />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(item.id) }}
            className="text-outline hover:text-error transition-colors duration-150"
            aria-label="删除"
          >
            <TrashIcon />
          </button>
        </div>
      </div>
    </Card>
  )
}

/* ── AddSheet ── */
function AddSheet({ open, onClose, onAdd, onEdit, editing = null, categories }) {
  const emptyForm = () => editing ? {
    brand:      editing.brand === '—' ? '' : (editing.brand || ''),
    name:       editing.name,
    nameCustom: true,
    subtitle:   editing.subtitle || '',
    category:   editing.category,
    specInput:  '',
    specs:      [...(editing.specs || [])],
    status:     editing.status || '可用',
    image:      editing.image || null,
  } : {
    brand: '', name: '', nameCustom: false, subtitle: '',
    category: categories[0] ?? '相机', specInput: '', specs: [], status: '可用', image: null,
  }
  const [form, setForm] = useState(emptyForm)
  const specRef = useRef(null)
  const fileRef = useRef(null)

  useEffect(() => { if (open) setForm(emptyForm()) }, [open])

  function set(key, val) { setForm((f) => ({ ...f, [key]: val })) }

  function selectPreset(name) {
    if (name === '自定义输入') {
      setForm(f => ({ ...f, name: '', nameCustom: true }))
      return
    }
    const presets = PRESETS[form.category] ?? []
    const p = presets.find(x => x.name === name)
    setForm(f => ({
      ...f,
      name,
      nameCustom: false,
      brand: p?.brand ?? f.brand,
      specs: p?.specs ? [...p.specs] : f.specs,
    }))
  }

  function selectCategory(cat) {
    setForm(f => ({ ...f, category: cat, name: '', nameCustom: false, specs: [], brand: '' }))
  }

  function addSpec() {
    const s = form.specInput.trim()
    if (s && !form.specs.includes(s)) set('specs', [...form.specs, s])
    set('specInput', '')
    specRef.current?.focus()
  }

  function removeSpec(s) { set('specs', form.specs.filter((x) => x !== s)) }

  function handleImageChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => set('image', ev.target.result)
    reader.readAsDataURL(file)
  }

  function submit() {
    if (!form.name.trim()) return
    const item = {
      ...(editing ?? { id: Date.now(), createdAt: new Date().toISOString() }),
      brand:    form.brand.trim() || '—',
      name:     form.name.trim(),
      subtitle: form.subtitle.trim(),
      category: form.category,
      specs:    form.specs,
      status:   form.status,
      image:    form.image,
    }
    if (editing) { onEdit?.(item) } else { onAdd(item) }
    onClose()
  }

  const field = 'w-full bg-surface-container-low border border-white/10 rounded px-3 py-2.5 text-body-sm font-body text-on-surface outline-none focus:border-white/30 transition-colors duration-150 placeholder:text-outline'
  const allPresets = PRESETS[form.category] ?? []
  const presetList = form.brand
    ? allPresets.filter(p => p.name === '自定义输入' || p.brand === form.brand)
    : allPresets

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}
          />
          <motion.div key="sheet"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            style={{
              position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 9999,
              height: '88vh',
              background: 'rgba(28,27,27,0.96)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
              borderTop: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px 16px 0 0',
              display: 'flex', flexDirection: 'column',
            }}
          >
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>
            <div className="flex items-center justify-between px-5 py-4 flex-shrink-0">
              <h2 className="font-display text-headline-md text-on-surface">{editing ? '编辑器材' : '添加器材'}</h2>
              <button onClick={onClose} className="text-outline hover:text-on-surface transition-colors"><CloseIcon /></button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 pb-10">
              <div className="flex flex-col gap-4">

                {/* 图片上传区 */}
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full rounded overflow-hidden transition-opacity duration-150 hover:opacity-80"
                  style={{ height: 120, background: 'radial-gradient(circle at center, #2a2a2a, #1c1b1b)', border: '1px dashed rgba(255,255,255,0.1)', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  {form.image
                    ? <img src={form.image} alt="preview" className="w-full h-full object-cover" style={{ position: 'absolute', inset: 0 }} />
                    : <>
                        <CategoryPlaceholder category={form.category} />
                        <span style={{ position: 'relative', zIndex: 1, fontSize: 11, fontFamily: 'Inter,sans-serif', color: 'rgba(255,255,255,0.22)', letterSpacing: '0.03em' }}>
                          {form.name ? `点击上传 ${form.name} 图片` : '点击上传图片'}
                        </span>
                      </>
                  }
                </button>

                {/* 分类 */}
                <div>
                  <p className="font-body text-label-caps text-outline uppercase tracking-widest mb-2">分类</p>
                  <div className="flex flex-wrap gap-2">
                    {categories.map(c => (
                      <button key={c} onClick={() => selectCategory(c)}
                        className="px-3 py-1.5 rounded border font-body text-body-sm transition-all duration-150"
                        style={form.category === c
                          ? { borderColor: '#e21b1b', background: 'rgba(226,27,27,0.1)', color: '#fff' }
                          : { borderColor: 'rgba(255,255,255,0.1)', background: 'transparent', color: 'rgba(255,255,255,0.5)' }
                        }>
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 品牌 */}
                <div>
                  <p className="font-body text-label-caps text-outline uppercase tracking-widest mb-2">品牌</p>
                  <div className="flex flex-wrap gap-2">
                    {BRANDS.map(b => (
                      <button key={b} onClick={() => setForm(f => ({ ...f, brand: b, name: '', nameCustom: false, specs: [] }))}
                        className="px-3 py-1.5 rounded border font-body text-body-sm transition-all duration-150"
                        style={form.brand === b
                          ? { borderColor: '#e21b1b', background: 'rgba(226,27,27,0.1)', color: '#fff' }
                          : { borderColor: 'rgba(255,255,255,0.1)', background: 'transparent', color: 'rgba(255,255,255,0.5)' }
                        }>
                        {b}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 器材名称 */}
                <div>
                  <p className="font-body text-label-caps text-outline uppercase tracking-widest mb-2">器材名称</p>
                  {presetList.length > 0 && !form.nameCustom ? (
                    <select
                      className={field + ' appearance-none'}
                      value={form.name}
                      onChange={e => selectPreset(e.target.value)}
                    >
                      <option value="" style={{ background: '#201f1f' }}>— 选择器材 —</option>
                      {presetList.map(p => (
                        <option key={p.name} value={p.name} style={{ background: '#201f1f' }}>{p.name}</option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex gap-2">
                      <input className={field} placeholder="器材名称 *" value={form.name}
                        onChange={e => set('name', e.target.value)} />
                      {form.nameCustom && (
                        <button onClick={() => setForm(f => ({ ...f, name: '', nameCustom: false }))}
                          className="flex-shrink-0 px-3 rounded border border-white/10 text-outline hover:text-on-surface text-body-sm transition-colors">
                          返回
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* 副标题 */}
                <input className={field} placeholder="副标题（如：旁轴数码相机）" value={form.subtitle}
                  onChange={(e) => set('subtitle', e.target.value)} />

                {/* 参数 */}
                <div>
                  <div className="flex gap-2">
                    <input ref={specRef} className={field} placeholder="添加参数（如 60MP）"
                      value={form.specInput}
                      onChange={(e) => set('specInput', e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSpec() } }}
                    />
                    <button onClick={addSpec}
                      className="flex-shrink-0 w-10 h-10 rounded bg-surface-container-high border border-white/10 flex items-center justify-center text-outline hover:text-on-surface transition-colors">
                      <PlusIcon size={16} />
                    </button>
                  </div>
                  {form.specs.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {form.specs.map((s) => (
                        <button key={s} onClick={() => removeSpec(s)}
                          className="flex items-center gap-1 px-2 py-0.5 bg-surface-container-high border border-white/5 rounded font-mono text-mono-data text-on-surface-variant">
                          {s}<span className="text-outline text-[10px]">×</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 状态 */}
                <div className="flex gap-2">
                  {['可用', '使用中', '维护中'].map((s) => (
                    <button key={s} onClick={() => set('status', s)}
                      className={[
                        'flex-1 py-2 rounded border text-body-sm font-body font-medium transition-all duration-150',
                        form.status === s
                          ? 'border-primary-container bg-primary-container/10 text-on-primary-container'
                          : 'border-white/10 text-on-surface-variant bg-surface-container-high',
                      ].join(' ')}>
                      {s}
                    </button>
                  ))}
                </div>

                {/* 提交 */}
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
export default function Inventory() {
  const [items,     setItems]     = useState([])
  const [query,     setQuery]     = useState('')
  const [filter,    setFilter]    = useState('全部器材')
  const [focused,   setFocused]   = useState(false)
  const [filters,   setFilters]   = useState(DEFAULT_FILTERS)
  const [adding,      setAdding]      = useState('')
  const [newTag,      setNewTag]      = useState(false)
  const [sheetOpen,   setSheetOpen]   = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const addInputRef = useRef(null)

  /* 初始化：从 IndexedDB 读取 */
  useEffect(() => {
    getAllEquipment()
      .then((rows) => setItems(rows.sort((a, b) => b.createdAt?.localeCompare(a.createdAt ?? '') ?? 0)))
      .catch(console.error)
  }, [])

  function startAdding() { setNewTag(true); setTimeout(() => addInputRef.current?.focus(), 50) }

  function commitTag(val) {
    const trimmed = (typeof val === 'string' ? val : '').trim()
    if (trimmed && !filters.includes(trimmed)) {
      setFilters((prev) => [...prev, trimmed])
      setFilter(trimmed)
    }
    setAdding('')
    setNewTag(false)
  }

  function removeFilter(tag) {
    setFilters((prev) => prev.filter((f) => f !== tag))
    if (filter === tag) setFilter('全部器材')
  }

  async function addItem(item) {
    await addEquipment(item).catch(console.error)
    setItems((prev) => [item, ...prev])
  }

  async function deleteItem(id) {
    await deleteEquipment(id).catch(console.error)
    setItems((prev) => prev.filter((i) => i.id !== id))
  }

  async function updateItemImage(id, image) {
    await updateEquipment(id, { image }).catch(console.error)
    setItems((prev) => prev.map((i) => i.id === id ? { ...i, image } : i))
  }

  async function updateItemStatus(id, status) {
    await updateEquipment(id, { status }).catch(console.error)
    setItems(prev => prev.map(i => i.id === id ? { ...i, status } : i))
  }

  async function editItem(item) {
    await updateEquipment(item.id, {
      brand: item.brand, name: item.name, subtitle: item.subtitle,
      category: item.category, specs: item.specs, status: item.status, image: item.image,
    }).catch(console.error)
    setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, ...item } : i))
  }

  const filtered = items.filter((item) => {
    const matchCat = filter === '全部器材' || item.category === filter
    const matchQ   = item.name.toLowerCase().includes(query.toLowerCase()) ||
                     item.brand.toLowerCase().includes(query.toLowerCase())
    return matchCat && matchQ
  })

  const categories = filters.filter((f) => f !== '全部')

  return (
    <div className="flex flex-col h-full relative">
      {/* ── 顶部 ── */}
      <div className="flex-shrink-0 px-5 pt-12 pb-4 bg-surface">
        <h1 className="font-display text-display-lg text-on-surface mb-2" style={{ letterSpacing: '-0.02em' }}>器材库</h1>
        <div style={{ width: 24, height: 1, background: '#e21b1b', marginBottom: 16 }} />

        {/* 搜索 */}
        <div className="relative mb-3 flex items-center gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-outline pointer-events-none"><SearchIcon /></span>
            <input
              type="text" placeholder="搜索器材..."
              value={query} onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
              className="w-full bg-surface-container text-on-surface font-body text-body-sm placeholder:text-outline rounded pl-10 pr-4 py-3 outline-none border-b-2 transition-colors duration-200"
              style={{ borderBottomColor: focused ? '#FF5625' : 'transparent' }}
            />
          </div>
          <button
            className="flex-shrink-0 w-10 h-10 rounded bg-surface-container flex items-center justify-center text-outline hover:text-on-surface transition-colors duration-150"
            aria-label="扫码"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
              <line x1="7" y1="12" x2="7" y2="12.01" strokeWidth="3" />
              <line x1="10" y1="9" x2="10" y2="15" />
              <line x1="13" y1="9" x2="13" y2="15" />
              <line x1="16" y1="12" x2="16" y2="12.01" strokeWidth="3" />
            </svg>
          </button>
        </div>

        {/* 筛选 */}
        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1 items-center">
          {filters.map((f) => (
            <FilterChip key={f} f={f} active={filter === f} isDefault={DEFAULT_FILTERS.includes(f)}
              onSelect={setFilter} onRemove={removeFilter} />
          ))}
          <AnimatePresence mode="wait">
            {newTag ? (
              <motion.div key="tag-input"
                initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 'auto' }} exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.18 }}
                className="flex-shrink-0 flex items-center gap-1.5 bg-surface-container-low border border-white/20 rounded-full pl-3 pr-1.5 py-1"
              >
                <input ref={addInputRef} value={adding}
                  onChange={(e) => setAdding(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitTag(adding)
                    if (e.key === 'Escape') { setNewTag(false); setAdding('') }
                  }}
                  onBlur={() => commitTag(adding)}
                  placeholder="分类名"
                  className="bg-transparent text-body-sm font-body text-on-surface outline-none placeholder:text-outline w-16"
                />
                <button onClick={() => commitTag(adding)}
                  className="w-5 h-5 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center flex-shrink-0">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </button>
              </motion.div>
            ) : (
              <motion.button key="tag-btn"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                whileTap={{ scale: 0.90 }}
                onClick={startAdding}
                className="flex-shrink-0 w-7 h-7 rounded border border-dashed border-white/20 text-outline hover:text-on-surface hover:border-white/40 flex items-center justify-center transition-colors duration-150"
                aria-label="添加分类"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── 列表 ── */}
      <div className="flex-1 overflow-y-auto px-5 py-3 pb-24 space-y-3">
        <AnimatePresence mode="popLayout">
          {filtered.length === 0 ? (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center pt-20 gap-3 text-outline">
              <div style={{ position: 'relative', width: 200, height: 100, flexShrink: 0 }}>
                <CategoryPlaceholder category="相机" />
              </div>
              <p className="font-body text-body-sm">暂无器材，点击 + 添加</p>
            </motion.div>
          ) : (
            filtered.map((item) => (
              <motion.div key={item.id} layout
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.18 }}>
                <EquipmentCard item={item} onDelete={deleteItem} onImageUpdate={updateItemImage}
                  onEdit={it => { setEditingItem(it); setSheetOpen(true) }}
                  onStatusChange={updateItemStatus} />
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
          style={{ position: 'fixed', right: 24, bottom: 100, zIndex: 9999, boxShadow: '0 0 20px rgba(226,27,27,0.35), 0 4px 12px rgba(0,0,0,0.5)' }}
          className="w-14 h-14 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center"
          aria-label="添加器材"
        >
          <PlusIcon />
        </motion.button>,
        document.body
      )}

      <AddSheet
        open={sheetOpen}
        onClose={() => { setSheetOpen(false); setEditingItem(null) }}
        onAdd={addItem}
        onEdit={editItem}
        editing={editingItem}
        categories={categories}
      />
    </div>
  )
}
