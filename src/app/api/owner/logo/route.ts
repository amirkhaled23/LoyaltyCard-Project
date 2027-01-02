import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const ALLOWED_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

const MAX_BYTES = 4 * 1024 * 1024;
const BUCKET_NAME = "shop-logos";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: shop } = await supabase
    .from("shops")
    .select("id")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  // Onboarding uploads the logo before the shop exists, so a shop row is not
  // required: without one the file goes under the owner's drafts folder and the
  // page carries the URL into the create call.

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image provided" }, { status: 400 });
  }

  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: "Unsupported format (use PNG, JPG, WebP, or SVG)" },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image must be smaller than 4 MB" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: buckets } = await admin.storage.listBuckets();
  const exists = (buckets ?? []).some((b) => b.name === BUCKET_NAME);

  if (!exists) {
    const { error: bucketErr } = await admin.storage.createBucket(BUCKET_NAME, {
      public: true,
      fileSizeLimit: MAX_BYTES,
    });
    if (bucketErr) {
      console.error("[Logo] Create bucket error:", bucketErr);
      return NextResponse.json(
        { error: "Storage bucket could not be created" },
        { status: 500 }
      );
    }
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (ext === "svg") {
    const svgText = buffer.toString("utf8");
    if (
      /<\s*script\b|on[a-z]+\s*=|javascript:|<\s*foreignObject\b|<\s*iframe\b|<\s*object\b|<\s*embed\b/i.test(
        svgText
      )
    ) {
      return NextResponse.json(
        { error: "SVG contains disallowed active content" },
        { status: 400 }
      );
    }
  }
  const folder = shop?.id ?? `drafts/${user.id}`;
  const filePath = `${folder}/${Date.now()}.${ext}`;

  const { error: uploadErr } = await admin.storage
    .from(BUCKET_NAME)
    .upload(filePath, buffer, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadErr) {
    console.error("[Logo] Upload error:", uploadErr);
    return NextResponse.json(
      { error: "Failed to upload logo" },
      { status: 500 }
    );
  }

  const { data: publicUrlData } = admin.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  return NextResponse.json({ url: publicUrlData.publicUrl });
}
