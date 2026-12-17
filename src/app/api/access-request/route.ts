import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const requestSchema = z.object({
  email: z.string().trim().email().max(254),
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional(),
});

export async function POST(request: NextRequest) {
  const parsed = requestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid access request" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("request_project_access", {
    p_email: parsed.data.email,
    p_full_name: parsed.data.full_name,
    p_phone: parsed.data.phone ?? null,
  });

  if (error) {
    const missingTable =
      error.message.toLowerCase().includes("membership_requests")
      || error.message.toLowerCase().includes("schema cache");
    return NextResponse.json({
      error: missingTable
        ? "Member request database setup is incomplete. Please apply the latest Supabase migration."
        : "Could not submit the request",
    }, { status: 400 });
  }

  return NextResponse.json({
    success: true,
    message: "Your request was submitted for manager approval.",
  });
}
