import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { containsContactDetails } from "@/lib/chat/contact-filter.mjs";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };
const maxImageBytes = 4 * 1024 * 1024;
const maxVoiceBytes = 4 * 1024 * 1024;
const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const voiceTypes = new Set(["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav"]);
const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "mp4",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
};

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

function hasExpectedSignature(type: string, bytes: Uint8Array) {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10";
  if (type === "image/webp")
    return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (type === "audio/webm") return bytes.slice(0, 4).join(",") === "26,69,223,163";
  if (type === "audio/ogg") return String.fromCharCode(...bytes.slice(0, 4)) === "OggS";
  if (type === "audio/mp4")
    return String.fromCharCode(...bytes.slice(4, 8)) === "ftyp";
  if (type === "audio/mpeg")
    return String.fromCharCode(...bytes.slice(0, 3)) === "ID3" ||
      (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  if (type === "audio/wav")
    return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WAVE";
  return false;
}

export async function GET(request: Request, { params }: Context) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Chat is not configured." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to view messages." }, { status: 401 });
  const { id } = await params;

  const { data: conversation, error: conversationError } = await supabase
    .from("conversations")
    .select("id, buyer_id, seller_id")
    .eq("id", id)
    .maybeSingle();
  if (conversationError) return NextResponse.json({ error: "Could not load conversation." }, { status: 500 });
  if (!conversation || ![conversation.buyer_id, conversation.seller_id].includes(user.id)) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }

  const { data: messages, error: messagesError } = await supabase
    .from("messages")
    .select("id, sender_id, recipient_id, body, message_type, moderation_status, attachment_path, attachment_content_type, created_at, read_at")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true })
    .limit(100);
  if (messagesError) return NextResponse.json({ error: "Could not load messages." }, { status: 500 });

  const unreadIds = (messages ?? [])
    .filter((message) => message.recipient_id === user.id && message.moderation_status === "approved" && !message.read_at)
    .map((message) => message.id);
  if (unreadIds.length) {
    const { error: readError } = await supabase
      .from("messages")
      .update({ read_at: new Date().toISOString() })
      .in("id", unreadIds);
    if (readError) return NextResponse.json({ error: "Messages loaded but read state could not be saved." }, { status: 500 });
  }

  const messagesWithUrls = await Promise.all((messages ?? []).map(async (message) => {
    if (!message.attachment_path || message.moderation_status === "rejected") {
      return { ...message, attachment_url: null };
    }
    const { data, error } = await supabase.storage
      .from("chat-attachments")
      .createSignedUrl(message.attachment_path, 120);
    if (error) throw new Error(`Could not load a chat attachment: ${error.message}`);
    return { ...message, attachment_url: data.signedUrl };
  }));
  return NextResponse.json({ messages: messagesWithUrls });
}

export async function POST(request: Request, { params }: Context) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Chat is not configured." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to send messages." }, { status: 401 });
  const { id } = await params;

  const { data: conversation, error: conversationError } = await supabase
    .from("conversations")
    .select("id, buyer_id, seller_id, status")
    .eq("id", id)
    .maybeSingle();
  if (conversationError) return NextResponse.json({ error: "Could not verify conversation." }, { status: 500 });
  if (!conversation || ![conversation.buyer_id, conversation.seller_id].includes(user.id)) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }
  if (conversation.status !== "active") return NextResponse.json({ error: "This conversation is closed." }, { status: 409 });

  const form = await request.formData();
  const body = String(form.get("body") ?? "").trim();
  const file = form.get("file");

  if (file instanceof File && file.size > 0) {
    const messageType = String(form.get("messageType") ?? "");
    const allowed = messageType === "image" ? imageTypes : messageType === "voice" ? voiceTypes : new Set<string>();
    const limit = messageType === "image" ? maxImageBytes : maxVoiceBytes;
    if (!allowed.has(file.type) || file.size > limit) {
      return NextResponse.json({ error: "Unsupported file type or size." }, { status: 400 });
    }
    if (body && containsContactDetails(body)) {
      return NextResponse.json({ error: "Contact details and off-platform links are not allowed in chat." }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!hasExpectedSignature(file.type, bytes)) {
      return NextResponse.json({ error: "The attachment does not match its declared file type." }, { status: 400 });
    }

    const serviceClient = createSupabaseAdminClient();
    if (!serviceClient) return NextResponse.json({ error: "Private chat uploads are not configured." }, { status: 503 });

    const messageId = randomUUID();
    const path = `${id}/${user.id}/${messageId}.${extensions[file.type]}`;
    const { data: createdId, error: createError } = await serviceClient.rpc("create_chat_media_message", {
      p_conversation_id: id,
      p_sender_id: user.id,
      p_message_type: messageType,
      p_body: body || null,
      p_attachment_path: path,
      p_content_type: file.type,
      p_size_bytes: file.size,
    });
    if (createError) {
      const status = createError.code === "42501" ? 403 : createError.code === "P0001" ? 429 : createError.code === "22023" ? 400 : 500;
      return NextResponse.json({ error: createError.message }, { status });
    }

    const { error: uploadError } = await supabase.storage
      .from("chat-attachments")
      .upload(path, bytes, { contentType: file.type, upsert: false });
    if (uploadError) {
      const { error: removeError } = await supabase.storage
        .from("chat-attachments")
        .remove([path]);
      const { error: discardError } = await supabase.rpc("discard_pending_chat_message", {
        p_message_id: createdId,
      });
      if (removeError || discardError) {
        return NextResponse.json({ error: "Attachment upload failed and its pending message could not be removed. Contact support." }, { status: 500 });
      }
      return NextResponse.json({ error: "Attachment upload failed. Try again." }, { status: 500 });
    }
    return NextResponse.json({ id: createdId, moderationStatus: "pending" }, { status: 201 });
  }

  if (!body) return NextResponse.json({ error: "Write a message or attach a photo or voice note." }, { status: 400 });
  if (containsContactDetails(body)) {
    return NextResponse.json({ error: "Contact details and off-platform links are not allowed in chat." }, { status: 400 });
  }

  const { data: messageId, error } = await supabase.rpc("send_chat_text", {
    p_conversation_id: id,
    p_body: body,
  });
  if (error) {
    const status = error.code === "42501" ? 403 : error.code === "P0001" ? 429 : error.code === "22023" ? 400 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
  return NextResponse.json({ id: messageId, moderationStatus: "approved" }, { status: 201 });
}
