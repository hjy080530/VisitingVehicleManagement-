'use client'

import { useState, useRef, useEffect } from 'react'

type ExitStatus = '출차' | '미출차'

interface VehicleRecord {
  id: number
  plateNumber: string
  entryDate: string       // "2026-04-05"
  exitDate: string        // "2026-04-05" or ""
  parkingDuration: string // "1시간 20분" 등 자유 입력
  status: ExitStatus
}

// 주차시간 문자열 → 분
function parseDurationMinutes(duration: string | null | undefined): number | null {
  if (!duration?.trim()) return null
  const hourMatch = duration.match(/(\d+)\s*시간/)
  const minMatch = duration.match(/(\d+)\s*분/)
  if (!hourMatch && !minMatch) return null
  return (hourMatch ? parseInt(hourMatch[1]) * 60 : 0) + (minMatch ? parseInt(minMatch[1]) : 0)
}

// 100분 무료, 초과분 30분당 1,000원
function calcAmount(duration: string | null | undefined): string {
  const mins = parseDurationMinutes(duration)
  if (mins === null) return '-'
  if (mins <= 100) return '무료'
  const fee = Math.ceil((mins - 100) / 30) * 1000
  return `${fee.toLocaleString()}원`
}


// ───── 공용 필터 드롭다운 ─────
function FilterDropdown({
  value,
  placeholder,
  options,
  onChange,
  width = 160,
}: {
  value: string
  placeholder: string
  options: { label: string; value: string }[]
  onChange: (v: string) => void
  width?: number
}) {
  const [open, setOpen] = useState(false)
  const selected = options.find((o) => o.value === value)

  return (
    <div
      className="relative"
      style={{ width }}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="bg-white border border-[#bbbcc2] rounded-[6px] h-[40px] flex items-center justify-between px-[16px] cursor-pointer"
        onClick={() => setOpen((p) => !p)}
      >
        <span
          className="text-[16px] font-normal leading-[1.6] whitespace-nowrap"
          style={{ color: selected ? '#21242c' : '#9497a0', fontFeatureSettings: "'ss05'" }}
        >
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDownIcon />
      </div>
      {open && (
        <div className="absolute top-[44px] left-0 bg-white border border-[#bbbcc2] rounded-[6px] shadow-sm z-10 overflow-hidden" style={{ minWidth: width }}>
          {options.map((opt) => (
            <div
              key={opt.value}
              className="h-[40px] flex items-center px-[16px] text-[16px] text-[#21242c] cursor-pointer hover:bg-[#fafafb] whitespace-nowrap"
              onClick={() => { onChange(opt.value); setOpen(false) }}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ───── 아이콘 ─────
function ChevronDownIcon({ color = '#70737C' }: { color?: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path d="M7 10L12 15L17 10" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path d="M21 21L16.514 16.506M19 10.5C19 15.194 15.194 19 10.5 19C5.806 19 2 15.194 2 10.5C2 5.806 5.806 2 10.5 2C15.194 2 19 5.806 19 10.5Z"
        stroke="#E3E3E3" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M10 4V16M4 10H16" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

// ───── 스와이프 (수정 + 삭제) 행 ─────
function SwipeableRow({
  vehicle,
  onDelete,
  onEdit,
  children,
}: {
  vehicle: VehicleRecord
  onDelete: (id: number) => void
  onEdit: (id: number) => void
  children: React.ReactNode
}) {
  const [offsetX, setOffsetX] = useState(0)
  const offsetRef = useRef(0)          // stale closure 방지용 ref
  const startXRef = useRef(0)
  const startOffsetRef = useRef(0)
  const isDraggingRef = useRef(false)
  const BTN = 80                        // 버튼 1개 너비
  const THRESHOLD = BTN * 2            // 수정 + 삭제 = 160px

  const setOffset = (v: number) => {
    offsetRef.current = v
    setOffsetX(v)
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    startXRef.current = e.clientX
    startOffsetRef.current = offsetRef.current
    isDraggingRef.current = true
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return
    const next = startOffsetRef.current + (e.clientX - startXRef.current)
    setOffset(Math.max(-THRESHOLD, Math.min(0, next)))
  }

  const handlePointerUp = () => {
    isDraggingRef.current = false
    const cur = offsetRef.current
    const start = startOffsetRef.current
    if (cur > start) {
      // 오른쪽으로 스와이프 → 절반 넘으면 닫기
      setOffset(cur > -THRESHOLD / 2 ? 0 : -THRESHOLD)
    } else {
      // 왼쪽으로 스와이프 → 절반 넘으면 열기
      setOffset(cur < -THRESHOLD / 2 ? -THRESHOLD : start)
    }
  }

  return (
    <div className="relative overflow-hidden rounded-[12px] shrink-0">
      {/* 뒤에 깔리는 버튼들 */}
      <div className="absolute right-0 top-0 h-full flex rounded-[12px] overflow-hidden" style={{ width: THRESHOLD }}>
        <div
          className="flex-1 flex items-center justify-center bg-[#3B82F6] cursor-pointer select-none"
          onClick={() => { setOffset(0); onEdit(vehicle.id) }}
        >
          <span className="text-white text-[14px] font-semibold">수정</span>
        </div>
        <div
          className="flex-1 flex items-center justify-center bg-[#FF3B30] cursor-pointer select-none"
          onClick={() => onDelete(vehicle.id)}
        >
          <span className="text-white text-[14px] font-semibold">삭제</span>
        </div>
      </div>

      {/* 실제 행 */}
      <div
        className="relative"
        style={{ transform: `translateX(${offsetX}px)`, transition: isDraggingRef.current ? 'none' : 'transform 0.2s ease', cursor: 'grab' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {children}
      </div>
    </div>
  )
}

// ───── 주차시간 입력 ([시간] 시간 [분] 분) ─────
function DurationInput({
  value,
  onChange,
  borderColor = '#bbbcc2',
}: {
  value: string
  onChange: (v: string) => void
  borderColor?: string
}) {
  const hourMatch = value.match(/(\d+)\s*시간/)
  const minMatch = value.match(/(\d+)\s*분/)
  const [hours, setHours] = useState(hourMatch ? hourMatch[1] : '')
  const [mins, setMins] = useState(minMatch ? minMatch[1] : '')

  const update = (h: string, m: string) => {
    const parts = []
    if (h) parts.push(`${h}시간`)
    if (m) parts.push(`${m}분`)
    onChange(parts.join(' '))
  }

  const numCls = `h-[36px] w-[44px] text-center text-[13px] text-[#21242c] bg-white rounded-[6px] outline-none placeholder-[#bbbcc2]`

  return (
    <div className="flex items-center gap-[4px]">
      <input
        type="number" min={0} placeholder="0"
        value={hours}
        onChange={(e) => { setHours(e.target.value); update(e.target.value, mins) }}
        className={numCls}
        style={{ border: `1px solid ${borderColor}` }}
      />
      <span className="text-[13px] text-[#21242c]">시간</span>
      <input
        type="number" min={0} max={59} placeholder="0"
        value={mins}
        onChange={(e) => { setMins(e.target.value); update(hours, e.target.value) }}
        className={numCls}
        style={{ border: `1px solid ${borderColor}` }}
      />
      <span className="text-[13px] text-[#21242c]">분</span>
    </div>
  )
}

// ───── 인라인 수정 행 ─────
function EditRow({ vehicle, onSave, onCancel }: {
  vehicle: VehicleRecord
  onSave: (v: VehicleRecord) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({ ...vehicle })
  const [statusOpen, setStatusOpen] = useState(false)
  const inputCls = 'w-full h-[36px] px-[10px] text-[13px] text-[#21242c] bg-white border border-[#3B82F6] rounded-[6px] outline-none focus:border-[#2563EB] placeholder-[#bbbcc2]'

  return (
    <div
      className="bg-[#eff6ff] border border-[#3B82F6] rounded-[12px] px-[32px] py-[12px] flex flex-col gap-[10px]"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-[24px]">
        <div className="flex flex-col gap-[4px] w-[90px]">
          <span className="text-[11px] text-[#3B82F6]">차량번호</span>
          <input type="text" value={form.plateNumber}
            onChange={(e) => setForm({ ...form, plateNumber: e.target.value })}
            className={inputCls} />
        </div>
        <div className="flex flex-col gap-[4px] w-[130px]">
          <span className="text-[11px] text-[#3B82F6]">입차일시</span>
          <input type="date" value={form.entryDate}
            onChange={(e) => setForm({ ...form, entryDate: e.target.value })}
            className={inputCls} />
        </div>
        <div className="flex flex-col gap-[4px] w-[130px]">
          <span className="text-[11px] text-[#3B82F6]">출차일시</span>
          <input type="date" value={form.exitDate}
            onChange={(e) => setForm({ ...form, exitDate: e.target.value })}
            className={inputCls} />
        </div>
        <div className="flex flex-col gap-[4px]">
          <span className="text-[11px] text-[#3B82F6]">주차시간</span>
          <DurationInput value={form.parkingDuration} onChange={(v) => setForm({ ...form, parkingDuration: v })} borderColor="#3B82F6" />
        </div>
        <div className="flex flex-col gap-[4px] w-[100px]">
          <span className="text-[11px] text-[#3B82F6]">출차여부</span>
          <div className="relative">
            <div className="bg-white border border-[#3B82F6] rounded-[6px] h-[36px] flex items-center justify-between pl-[10px] pr-[8px] cursor-pointer"
              onClick={() => setStatusOpen((p) => !p)}>
              <span className="text-[13px] text-[#21242c]">{form.status}</span>
              <ChevronDownIcon color="#3B82F6" />
            </div>
            {statusOpen && (
              <div className="absolute top-[40px] left-0 w-full bg-white border border-[#bbbcc2] rounded-[6px] shadow-sm z-10 overflow-hidden">
                {(['출차', '미출차'] as ExitStatus[]).map((opt) => (
                  <div key={opt} className="h-[36px] flex items-center px-[10px] text-[13px] text-[#21242c] cursor-pointer hover:bg-[#fafafb]"
                    onClick={() => { setForm({ ...form, status: opt }); setStatusOpen(false) }}>
                    {opt}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-[4px] w-[90px]">
          <span className="text-[11px] text-[#3B82F6]">금액 (자동)</span>
          <div className="h-[36px] px-[10px] flex items-center bg-white border border-[#eef0f2] rounded-[6px]">
            {(() => { const a = calcAmount(form.parkingDuration); return <span className={`text-[13px] font-semibold ${a === '무료' ? 'text-[#3B82F6]' : 'text-[#21242c]'}`}>{a}</span> })()}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-[8px] justify-end">
        <button onClick={onCancel}
          className="h-[32px] px-[16px] rounded-[6px] border border-[#bbbcc2] text-[#70737c] text-[13px] font-semibold cursor-pointer hover:bg-[#fafafb] transition-colors">
          취소
        </button>
        <button onClick={() => onSave(form)} disabled={!form.plateNumber || !form.entryDate}
          className="h-[32px] px-[16px] rounded-[6px] bg-[#3B82F6] text-white text-[13px] font-semibold cursor-pointer hover:bg-[#2563EB] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
          저장
        </button>
      </div>
    </div>
  )
}

// ───── 인라인 추가 행 ─────
function AddRow({ onAdd, onCancel }: {
  onAdd: (v: Omit<VehicleRecord, 'id'>) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    plateNumber: '',
    entryDate: '',
    exitDate: '',
    parkingDuration: '',
    status: '미출차' as ExitStatus,
  })
  const [statusOpen, setStatusOpen] = useState(false)

  const inputCls = 'w-full h-[36px] px-[10px] text-[13px] text-[#21242c] bg-white border border-[#bbbcc2] rounded-[6px] outline-none focus:border-[#3B82F6] placeholder-[#bbbcc2]'

  return (
    <div
      className="bg-[#f5f9ff] border border-[#eef0f2] rounded-[12px] h-[64px] flex items-center justify-between pl-[32px] pr-[56px]"
      onClick={(e) => e.stopPropagation()}
    >
      {/* 왼쪽: 입력 필드들 */}
      <div className="flex items-center gap-[48px]">
        <input type="text" placeholder="차량번호" value={form.plateNumber}
          onChange={(e) => setForm({ ...form, plateNumber: e.target.value })}
          className={inputCls} style={{ width: 90 }} />

        <input type="date" value={form.entryDate}
          onChange={(e) => setForm({ ...form, entryDate: e.target.value })}
          className={inputCls} style={{ width: 110 }} />

        <input type="date" value={form.exitDate}
          onChange={(e) => setForm({ ...form, exitDate: e.target.value })}
          className={inputCls} style={{ width: 110 }} />

        <DurationInput value={form.parkingDuration} onChange={(v) => setForm({ ...form, parkingDuration: v })} />

        {/* 출차여부 미니 드롭다운 */}
        <div className="relative" style={{ width: 100 }}>
          <div
            className="bg-white border border-[#bbbcc2] rounded-[6px] h-[40px] flex items-center justify-between pl-[16px] pr-[10px] cursor-pointer"
            onClick={() => setStatusOpen((p) => !p)}
          >
            <span className="text-[15px] text-[#21242c]">{form.status}</span>
            <ChevronDownIcon color="#21242c" />
          </div>
          {statusOpen && (
            <div className="absolute top-[44px] left-0 w-full bg-white border border-[#bbbcc2] rounded-[6px] shadow-sm z-10 overflow-hidden">
              {(['출차', '미출차'] as ExitStatus[]).map((opt) => (
                <div key={opt}
                  className="h-[40px] flex items-center px-[16px] text-[15px] text-[#21242c] cursor-pointer hover:bg-[#fafafb]"
                  onClick={() => { setForm({ ...form, status: opt }); setStatusOpen(false) }}>
                  {opt}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 오른쪽: 취소·추가 버튼 (금액 자리) */}
      <div className="flex items-center gap-[8px]">
        <button onClick={onCancel}
          className="h-[32px] px-[14px] rounded-[6px] border border-[#bbbcc2] text-[#70737c] text-[13px] font-semibold cursor-pointer hover:bg-[#eef0f2] transition-colors">
          취소
        </button>
        <button
          onClick={() => { if (!form.plateNumber || !form.entryDate) return; onAdd({ ...form }) }}
          disabled={!form.plateNumber || !form.entryDate}
          className="h-[32px] px-[14px] rounded-[6px] bg-[#3B82F6] text-white text-[13px] font-semibold cursor-pointer hover:bg-[#2563EB] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          추가
        </button>
      </div>
    </div>
  )
}

// ───── 메인 페이지 ─────
export default function ExitManagementPage() {
  const [data, setData] = useState<VehicleRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<ExitStatus | ''>('')
  const [searchQuery, setSearchQuery] = useState('')
  const [openRowDropdown, setOpenRowDropdown] = useState<number | null>(null)
  const [showAddRow, setShowAddRow] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  const statusOptions: ExitStatus[] = ['출차', '미출차']

  // 목록 조회
  useEffect(() => {
    fetch('/api/vehicles')
      .then((r) => r.json())
      .then((rows) => setData(rows))
      .finally(() => setLoading(false))
  }, [])

  // 추가
  const handleAdd = async (v: Omit<VehicleRecord, 'id'>) => {
    const res = await fetch('/api/vehicles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(v),
    })
    const created = await res.json()
    setData((p) => [created, ...p])
    setShowAddRow(false)
  }

  // 수정
  const handleSave = async (v: VehicleRecord) => {
    const res = await fetch(`/api/vehicles/${v.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(v),
    })
    const updated = await res.json()
    setData((p) => p.map((r) => r.id === updated.id ? updated : r))
    setEditingId(null)
  }

  // 삭제
  const handleDelete = async (id: number) => {
    await fetch(`/api/vehicles/${id}`, { method: 'DELETE' })
    setData((p) => p.filter((v) => v.id !== id))
  }

  // 출차여부 즉시 변경
  const handleStatusChange = async (id: number, status: ExitStatus) => {
    const target = data.find((v) => v.id === id)
    if (!target) return
    const res = await fetch(`/api/vehicles/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...target, status }),
    })
    const updated = await res.json()
    setData((p) => p.map((r) => r.id === updated.id ? updated : r))
    setOpenRowDropdown(null)
  }

  const filtered = data
    .filter((v) => {
      const matchStatus = statusFilter === '' || v.status === statusFilter
      const matchSearch = searchQuery === '' || v.plateNumber.includes(searchQuery)
      return matchStatus && matchSearch
    })
    .sort((a, b) => {
      const diff = a.entryDate.localeCompare(b.entryDate)
      return sortOrder === 'asc' ? diff : -diff
    })

  const ss = { fontFeatureSettings: "'ss05'" }
  const headCls = 'text-[#70737c] text-[16px] font-normal leading-[1.6]'
  const cellCls = 'text-[#21242c] text-[15px] font-normal leading-[1.6] whitespace-nowrap'

  return (
    <div
      className="bg-white min-h-screen px-[60px] pt-[64px] pb-[120px]"
      style={{ fontFamily: "'Pretendard Variable', sans-serif" }}
      onClick={() => { setOpenRowDropdown(null) }}
    >
      {/* 제목 */}
      <h1 className="text-[#21242c] text-[36px] font-bold leading-[1.4] tracking-[0.25px]" style={ss}>
        출차 관리
      </h1>

      {/* 필터 바 */}
      <div className="flex items-center justify-between mt-[45px]">
        <div className="flex items-center gap-[12px]">
          <FilterDropdown
            value={statusFilter}
            placeholder="출차여부"
            options={[
              { label: '전체', value: '' },
              { label: '출차', value: '출차' },
              { label: '미출차', value: '미출차' },
            ]}
            onChange={(v) => setStatusFilter(v as ExitStatus | '')}
          />
          <FilterDropdown
            value={sortOrder}
            placeholder="입차 정렬"
            options={[
              { label: '입차 최신순', value: 'desc' },
              { label: '입차 오래된순', value: 'asc' },
            ]}
            onChange={(v) => setSortOrder(v as 'asc' | 'desc')}
            width={180}
          />
        </div>

        <div className="border border-[#eef0f2] rounded-[4px] flex items-center justify-between px-[12px] py-[8px] w-[223px]">
          <input type="text" placeholder="차량 번호" value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="text-[16px] font-normal leading-[1.6] text-[#70737c] placeholder-[#70737c] bg-transparent outline-none w-full"
            style={ss} />
          <SearchIcon />
        </div>
      </div>

      {/* 테이블 헤더 */}
      <div className="bg-[#fafafb] rounded-[12px] h-[64px] flex items-center justify-between pl-[32px] pr-[56px] mt-[8px]">
        <div className="flex items-center gap-[48px]">
          <span className={`${headCls} w-[90px]`} style={ss}>차량번호</span>
          <span className={`${headCls} w-[110px]`} style={ss}>입차일시</span>
          <span className={`${headCls} w-[110px]`} style={ss}>출차일시</span>
          <span className={`${headCls} w-[110px]`} style={ss}>주차시간</span>
          <span className={`${headCls} w-[100px]`} style={ss}>출차여부</span>
        </div>
        <span className={`${headCls} w-[60px]`} style={ss}>금액</span>
      </div>

      {/* 데이터 행 */}
      <div className="flex flex-col gap-[12px] mt-[12px]">
        {loading && (
          <div className="text-center py-[40px] text-[#9497a0] text-[16px]">불러오는 중...</div>
        )}
        {!loading && filtered.length === 0 && !showAddRow && (
          <div className="text-center py-[40px] text-[#9497a0] text-[16px]">데이터가 없습니다</div>
        )}
        {filtered.map((vehicle) => (
          editingId === vehicle.id ? (
            <EditRow
              key={vehicle.id}
              vehicle={vehicle}
              onSave={handleSave}
              onCancel={() => setEditingId(null)}
            />
          ) : (
          <SwipeableRow key={vehicle.id} vehicle={vehicle}
            onDelete={handleDelete}
            onEdit={(id) => { setEditingId(id); setOpenRowDropdown(null) }}
          >
            <div className="bg-white border border-[#eef0f2] rounded-[12px] h-[64px] flex items-center justify-between pl-[32px] pr-[56px]">
              <div className="flex items-center gap-[48px]">
                <span className={`${cellCls} w-[90px]`} style={ss}>{vehicle.plateNumber}</span>
                <span className={`${cellCls} w-[110px]`} style={ss}>{vehicle.entryDate || '-'}</span>
                <span className={`${cellCls} w-[110px]`} style={ss}>{vehicle.exitDate || '-'}</span>
                <span className={`${cellCls} w-[110px]`} style={ss}>{vehicle.parkingDuration || '-'}</span>

                {/* 출차여부 드롭다운 */}
                <div className="relative w-[100px]" onClick={(e) => e.stopPropagation()}>
                  <div
                    className="bg-white border border-[#bbbcc2] rounded-[6px] h-[40px] flex items-center justify-between pl-[16px] pr-[10px] cursor-pointer"
                    onClick={() => setOpenRowDropdown(openRowDropdown === vehicle.id ? null : vehicle.id)}
                  >
                    <span className={cellCls} style={ss}>{vehicle.status}</span>
                    <ChevronDownIcon color="#21242c" />
                  </div>
                  {openRowDropdown === vehicle.id && (
                    <div className="absolute top-[44px] left-0 w-full bg-white border border-[#bbbcc2] rounded-[6px] shadow-sm z-10 overflow-hidden">
                      {statusOptions.map((opt) => (
                        <div key={opt}
                          className="h-[40px] flex items-center px-[16px] text-[16px] text-[#21242c] cursor-pointer hover:bg-[#fafafb]"
                          onClick={() => handleStatusChange(vehicle.id, opt as ExitStatus)}>{opt}</div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {(() => { const a = calcAmount(vehicle.parkingDuration); return <span className={`${cellCls} font-semibold`} style={{ ...ss, color: a === '무료' ? '#3B82F6' : '#21242c' }}>{a}</span> })()}
            </div>
          </SwipeableRow>
          )
        ))}

        {/* 인라인 추가 행 */}
        {showAddRow && (
          <AddRow
            onAdd={handleAdd}
            onCancel={() => setShowAddRow(false)}
          />
        )}
      </div>

      {/* 차량 추가 버튼 */}
      {!showAddRow && (
        <div className="fixed bottom-[40px] right-[60px]">
          <button
            onClick={() => setShowAddRow(true)}
            className="flex items-center gap-[8px] bg-[#3B82F6] hover:bg-[#2563EB] active:bg-[#1D4ED8] text-white text-[16px] font-semibold px-[24px] h-[52px] rounded-[12px] shadow-lg transition-colors cursor-pointer"
            style={{ fontFamily: "'Pretendard Variable', sans-serif" }}
          >
            <PlusIcon />
            차량 추가
          </button>
        </div>
      )}
    </div>
  )
}
