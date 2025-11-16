import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const objectId = searchParams.get('object_id');
    const status = searchParams.get('status') || 'pending';

    let query = supabase
      .from('problems')
      .select('*')
      .eq('status', status)
      .order('datetime', { ascending: false });

    if (objectId) {
      query = query.eq('object_id', objectId);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json({ data });
  } catch (error: unknown) {
    console.error('Error fetching problems:', error);
    const message = error instanceof Error ? error.message : 'Failed to fetch problems';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
