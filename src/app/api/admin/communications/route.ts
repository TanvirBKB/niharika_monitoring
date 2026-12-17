import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function requireAdministrator(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>) {
  const { data: userData, error } = await supabase.auth.getUser();
  if (error || !userData.user) return null;

  const [{ data: membership }, { data: roles }] = await Promise.all([
    supabase
      .from("project_members")
      .select("project_id")
      .eq("user_id", userData.user.id)
      .eq("is_active", true)
      .limit(1)
      .maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userData.user.id),
  ]);

  const roleNames = roles?.map((row) => row.role) ?? [];
  if (!membership?.project_id) return null;
  const isAdministrator =
    roleNames.includes("manager") ||
    roleNames.includes("project_administrator") ||
    roleNames.includes("treasurer");

  return isAdministrator
    ? { userId: userData.user.id, projectId: membership.project_id }
    : null;
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const actor = await requireAdministrator(supabase);
  if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [{ data: announcements, error: announcementError }, { data: meetings, error: meetingError }] =
    await Promise.all([
      supabase
        .from("announcements")
        .select("id, title_en, title_bn, body_en, body_bn, type, is_published, published_at, created_at")
        .eq("project_id", actor.projectId)
        .order("created_at", { ascending: false }),
      supabase
        .from("meetings")
        .select("id, title_en, title_bn, meeting_date, meeting_time, venue_en, venue_bn, description_en, description_bn, agenda_en, agenda_bn, status, created_at")
        .eq("project_id", actor.projectId)
        .order("meeting_date", { ascending: true })
        .order("meeting_time", { ascending: true }),
    ]);

  if (announcementError) return NextResponse.json({ error: announcementError.message }, { status: 500 });
  if (meetingError) return NextResponse.json({ error: meetingError.message }, { status: 500 });

  return NextResponse.json({ announcements: announcements ?? [], meetings: meetings ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const actor = await requireAdministrator(supabase);
  if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const url = new URL(request.url);
  if (url.searchParams.get("action") === "meeting") {
    const parsed = z.object({
      title_en: z.string().trim().min(2).max(160),
      title_bn: z.string().trim().min(2).max(160),
      meeting_date: z.string().date(),
      meeting_time: z.string().min(5).max(8),
      venue_en: z.string().trim().max(200).optional(),
      venue_bn: z.string().trim().max(200).optional(),
      description_en: z.string().trim().max(3000).optional(),
      description_bn: z.string().trim().max(3000).optional(),
      agenda_en: z.string().trim().max(3000).optional(),
      agenda_bn: z.string().trim().max(3000).optional(),
    }).safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid meeting" }, { status: 400 });

    const { data, error } = await supabase
      .from("meetings")
      .insert({
        project_id: actor.projectId,
        title_en: parsed.data.title_en,
        title_bn: parsed.data.title_bn,
        meeting_date: parsed.data.meeting_date,
        meeting_time: parsed.data.meeting_time,
        venue_en: parsed.data.venue_en || null,
        venue_bn: parsed.data.venue_bn || null,
        description_en: parsed.data.description_en || null,
        description_bn: parsed.data.description_bn || null,
        agenda_en: parsed.data.agenda_en || null,
        agenda_bn: parsed.data.agenda_bn || null,
        created_by: actor.userId,
      })
      .select("id")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true, meeting_id: data.id });
  }

  const parsed = z.object({
    title_en: z.string().trim().min(2).max(160),
    title_bn: z.string().trim().min(2).max(160),
    body_en: z.string().trim().min(2).max(5000),
    body_bn: z.string().trim().min(2).max(5000),
    type: z.enum(["general", "contribution_reminder", "meeting", "construction_update", "important_notice"]),
    is_published: z.boolean(),
  }).safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid announcement" }, { status: 400 });

  const { data, error } = await supabase
    .from("announcements")
    .insert({
      project_id: actor.projectId,
      title_en: parsed.data.title_en,
      title_bn: parsed.data.title_bn,
      body_en: parsed.data.body_en,
      body_bn: parsed.data.body_bn,
      type: parsed.data.type,
      is_published: parsed.data.is_published,
      published_at: parsed.data.is_published ? new Date().toISOString() : null,
      created_by: actor.userId,
    })
    .select("id")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, announcement_id: data.id });
}
