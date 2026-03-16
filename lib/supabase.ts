import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!

export const supabase = createClient(supabaseUrl, supabaseKey)

export type VehicleRow = {
  id: number
  plate_number: string
  entry_date: string
  exit_date: string | null
  parking_duration_minutes: number | null
  status: string
  created_at: string
}
