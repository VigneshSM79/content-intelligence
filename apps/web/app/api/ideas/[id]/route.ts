import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/db'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const { data, error } = await supabase
      .from('ideas')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error

    return NextResponse.json(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[GET /api/ideas/[id]]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status, my_angle, hook_style, format, idea_card } = body

    const updates: Record<string, unknown> = {}
    if (status !== undefined) updates.status = status
    if (my_angle !== undefined) updates.my_angle = my_angle
    if (hook_style !== undefined) updates.hook_style = hook_style
    if (format !== undefined) updates.format = format
    if (idea_card !== undefined) updates.idea_card = idea_card

    const { data, error } = await supabase
      .from('ideas')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[PATCH /api/ideas/[id]]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
