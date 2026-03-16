import { NextResponse } from 'next/server'
import { supabase, VehicleRow } from '@/lib/supabase'

function toMinutes(duration: string | null | undefined): number | null {
  if (!duration?.trim()) return null
  const h = duration.match(/(\d+)\s*시간/)
  const m = duration.match(/(\d+)\s*분/)
  if (!h && !m) return null
  return (h ? parseInt(h[1]) * 60 : 0) + (m ? parseInt(m[1]) : 0)
}

function fromMinutes(mins: number | null): string {
  if (mins === null) return ''
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return `${m}분`
  if (m === 0) return `${h}시간`
  return `${h}시간 ${m}분`
}

function toClient(row: VehicleRow) {
  return {
    id: row.id,
    plateNumber: row.plate_number,
    entryDate: row.entry_date,
    exitDate: row.exit_date ?? '',
    parkingDuration: fromMinutes(row.parking_duration_minutes),
    status: row.status,
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await req.json()

  const { data, error } = await supabase
    .from('vehicle_records')
    .update({
      plate_number: body.plateNumber,
      entry_date: body.entryDate,
      exit_date: body.exitDate || null,
      parking_duration_minutes: toMinutes(body.parkingDuration),
      status: body.status,
    })
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(toClient(data as VehicleRow))
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const { error } = await supabase
    .from('vehicle_records')
    .delete()
    .eq('id', id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
