"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

type ChatMessage = {
  id: string;
  sender_id: string;
  body: string | null;
  message_type: "text" | "image" | "voice";
  moderation_status: "pending" | "approved" | "rejected";
  attachment_url: string | null;
  created_at: string;
};

type Props = {
  conversationId: string;
  currentUserId: string;
};

export function ChatRoom({ conversationId, currentUserId }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [body, setBody] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadMessages = useCallback(async () => {
    try {
      const response = await fetch(`/api/chat/conversations/${conversationId}/messages`, { cache: "no-store" });
      const result = await response.json() as { messages?: ChatMessage[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not load messages.");
      setMessages(result.messages ?? []);
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load messages.");
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void loadMessages(), 0);
    const timer = window.setInterval(() => void loadMessages(), 8000);
    return () => {
      window.clearTimeout(initialLoad);
      window.clearInterval(timer);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, [loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim() && !selectedFile) return;
    setBusy(true);
    setError("");
    const formData = new FormData();
    formData.set("body", body);
    if (selectedFile) {
      formData.set("file", selectedFile);
      formData.set("messageType", selectedFile.type.startsWith("image/") ? "image" : "voice");
    }

    try {
      const response = await fetch(`/api/chat/conversations/${conversationId}/messages`, {
        method: "POST",
        body: formData,
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not send message.");
      setBody("");
      setSelectedFile(null);
      await loadMessages();
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Could not send message.");
    } finally {
      setBusy(false);
    }
  }

  async function startRecording() {
    setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        throw new Error("Voice recording is not supported by this browser.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferredType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/ogg")
          ? "audio/ogg"
          : "";
      const recorder = new MediaRecorder(stream, preferredType ? { mimeType: preferredType } : undefined);
      recorderRef.current = recorder;
      chunksRef.current = [];
      let totalBytes = 0;
      let exceedsLimit = false;
      recorder.ondataavailable = (event) => {
        if (!event.data.size) return;
        totalBytes += event.data.size;
        if (totalBytes > 4 * 1024 * 1024) {
          exceedsLimit = true;
          setError("Voice notes must be no larger than 4 MB.");
          recorder.stop();
          return;
        }
        chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const type = (recorder.mimeType || "audio/webm").split(";")[0];
        const extension = type.includes("ogg") ? "ogg" : "webm";
        if (!exceedsLimit) {
          const blob = new Blob(chunksRef.current, { type });
          setSelectedFile(new File([blob], `voice-note.${extension}`, { type }));
        }
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setRecording(false);
      };
      recorder.start(1000);
      setRecording(true);
    } catch (recordError) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setError(recordError instanceof Error ? recordError.message : "Could not start voice recording.");
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }

  return (
    <section aria-label="Conversation" className="chat-room">
      <div className="chat-safety-note">
        <strong>Keep conversations here</strong>
        <p>Phone numbers, emails, social handles and off-platform links are blocked. Photos and voice notes stay private until a moderator reviews them.</p>
      </div>
      <div aria-live="polite" aria-relevant="additions" className="chat-messages">
        {loading ? <p className="chat-empty">Loading conversation…</p> : messages.length === 0 ? <p className="chat-empty">No messages yet. Start the conversation here.</p> : messages.map((message) => {
          const own = message.sender_id === currentUserId;
          return (
            <article className={`chat-message ${own ? "chat-message-own" : ""}`} key={message.id}>
              <span className="chat-sender">{own ? "You" : "Participant"}</span>
              {message.body && <p>{message.body}</p>}
              {message.message_type === "image" && message.attachment_url && (
                // This private URL is generated server-side after the message RLS policy allows access.
                // eslint-disable-next-line @next/next/no-img-element
                <img alt="Shared chat attachment" className="chat-image" loading="lazy" src={message.attachment_url} />
              )}
              {message.message_type === "voice" && message.attachment_url && <audio controls preload="none" src={message.attachment_url}>Voice note</audio>}
              {message.moderation_status === "pending" && <span className="chat-moderation">Waiting for moderator review</span>}
              {message.moderation_status === "rejected" && <span className="chat-moderation chat-moderation-rejected">Attachment was not approved</span>}
              <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString("en-NG")}</time>
            </article>
          );
        })}
        <div ref={bottomRef} />
      </div>
      {error && <p aria-live="polite" className="form-message">{error}</p>}
      <form className="chat-composer" onSubmit={(event) => void send(event)}>
        {selectedFile && <div className="selected-attachment">{selectedFile.name}<button onClick={() => setSelectedFile(null)} type="button">Remove</button></div>}
        <textarea
          aria-label="Chat message"
          maxLength={2000}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Write a message — contact details and links are blocked"
          rows={3}
          value={body}
        />
        <div className="chat-composer-actions">
          <label className="chat-file-button">
            Add photo or voice note (up to 4 MB)
            <input
              accept="image/jpeg,image/png,image/webp,audio/webm,audio/ogg,audio/mp4,audio/mpeg,audio/wav"
              onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
              type="file"
            />
          </label>
          {recording
            ? <button className="chat-tool-button chat-recording" onClick={stopRecording} type="button">Stop recording</button>
            : <button className="chat-tool-button" onClick={() => void startRecording()} type="button">Record voice note</button>}
          <button className="button button-small" disabled={busy || (!body.trim() && !selectedFile)} type="submit">{busy ? "Sending..." : "Send"}</button>
        </div>
      </form>
    </section>
  );
}
