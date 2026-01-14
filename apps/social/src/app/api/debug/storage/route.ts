import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET() {
  const results: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
  };

  // Check env vars
  results.hasSupabaseUrl = !!process.env.NEXT_PUBLIC_SUPABASE_URL;
  results.hasServiceKey = !!process.env.SUPABASE_SERVICE_ROLE_KEY;
  results.supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "NOT SET";

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    results.error = "Missing Supabase credentials";
    return NextResponse.json(results);
  }

  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // List buckets
    const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();

    if (bucketsError) {
      results.bucketsError = bucketsError.message;
    } else {
      results.buckets = buckets?.map(b => ({ name: b.name, public: b.public })) || [];
      results.hasMediaBucket = buckets?.some(b => b.name === "media") || false;
    }

    // If media bucket exists, try to list files
    if (results.hasMediaBucket) {
      const { data: files, error: filesError } = await supabase.storage
        .from("media")
        .list("uploads", { limit: 5 });

      if (filesError) {
        results.filesError = filesError.message;
      } else {
        results.sampleFiles = files?.slice(0, 3).map(f => f.name) || [];
      }
    }

  } catch (error) {
    results.error = error instanceof Error ? error.message : "Unknown error";
  }

  return NextResponse.json(results);
}
