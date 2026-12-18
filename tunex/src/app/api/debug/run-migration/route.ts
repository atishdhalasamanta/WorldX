import { NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function POST() {
  try {
    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ error: "Missing env vars" }, { status: 500 });
    }

    // Try using the Supabase Management API to run SQL
    const projectRef = supabaseUrl.replace("https://", "").replace(".supabase.co", "");
    
    const response = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({
        query: `
          alter table public.songs 
            add column if not exists featured_artists text,
            add column if not exists cover_storage_path text,
            add column if not exists audio_storage_path text,
            add column if not exists explicit boolean not null default false,
            add column if not exists created_by uuid references auth.users(id) on delete set null,
            add column if not exists thumbnail text,
            add column if not exists thumbnail_storage_path text,
            add column if not exists composer text,
            add column if not exists lyricist text,
            add column if not exists album_id uuid references public.albums(id) on delete set null,
            add column if not exists track_number integer default 0;
        `
      }),
    });

    const result = await response.json();
    return NextResponse.json({ status: response.status, result });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
