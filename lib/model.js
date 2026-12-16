// Shared, browser-safe data model for the session-demo-backup format (v2).
// The export logic that needs adm-zip / Buffer lives in lib/exporter.js (server only).

// ---------- helpers ----------

export function uid() {
  // 128-hex-char id, same shape as the example's sessionId values
  const bytes = new Uint8Array(32);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 32; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return "05" + Array.from(bytes.slice(1)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const nowMs = () => Date.now();

export function fmtTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function fmtDate(ts) {
  return new Date(ts).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
}

export const fmtDateTime = (ts) => `${fmtDate(ts)} · ${fmtTime(ts)}`;

export function sameDay(a, b) {
  const x = new Date(a);
  const y = new Date(b);
  return (
    x.getFullYear() === y.getFullYear() &&
    x.getMonth() === y.getMonth() &&
    x.getDate() === y.getDate()
  );
}

export function toLocalInput(ms) {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function fromLocalInput(value) {
  return value ? new Date(value).getTime() : nowMs();
}

export function slug(s) {
  return (
    (s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 16) || "user"
  );
}

export const extFor = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "audio/mp4": "m4a",
  "application/pdf": "pdf",
};

export function fmtDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function fmtMs(ms) {
  return fmtDuration((ms || 0) / 1000);
}

// ---------- factories ----------

export function newContact() {
  return {
    id: uid(), // client-side key (not exported)
    sessionId: uid(),
    name: "New Contact",
    nickname: "",
    approved: true,
    approvedMe: true,
    avatarMode: "initials", // initials | upload | url
    avatarUrl: "",
    avatarData: null, // { base64, contentType }
  };
}

export function newMessage(direction = "incoming", ts = nowMs()) {
  return {
    id: uid(),
    direction,
    type: "text", // text | media | call
    body: "",
    timestamp: ts,
    isRead: true,
    readReceiptCount: 0,
    isDeleted: false,
    callType: "incoming", // for type === "call"
    callDurationSeconds: 0,
    attachments: [],
  };
}

export function newAttachment(contentType = "image/png") {
  return {
    id: uid(),
    contentType,
    fileName: defaultFileName(contentType),
    mode: "template", // template (built-in sample) | upload (user bytes) | url (CDN ref)
    url: "",
    dataBase64: null,
    width: 512,
    height: 512,
    caption: "",
    isVoiceNote: contentType === "audio/mp4",
    audioDurationMs: 3000,
  };
}

export function defaultFileName(ct) {
  const ext = extFor[ct] || "bin";
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  if (ct === "audio/mp4") return `Session-VoiceMessage_${stamp}.mp4`;
  if (ct === "application/pdf") return `document-${stamp}.pdf`;
  return `image-${stamp}.${ext}`;
}

// ---------- demo document ----------

// Seed data mirrors the example backup so the app opens on something familiar.
export function seedDocument() {
  const t = (daysAgo, h, m) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    d.setHours(h, m, 0, 0);
    return d.getTime();
  };
  const mk = (name, nickname) => ({ ...newContact(), name, nickname: nickname || "" });
  const mia = mk("Mia Chen", "Mia");
  const liam = mk("Liam Walker", "");
  const ava = { ...mk("Ava Jones", ""), avatarMode: "url", avatarUrl: "https://picsum.photos/seed/ava42/512/512.jpg" };
  const noah = { ...mk("Noah Kim", ""), avatarMode: "url", avatarUrl: "https://picsum.photos/seed/noah9/512/512.jpg" };

  const msg = (o) => ({ ...newMessage(), ...o });

  return {
    exportedAt: nowMs(),
    contacts: [mia, liam, ava, noah],
    chats: [
      {
        id: uid(),
        contactId: mia.id,
        approved: true,
        blocked: false,
        messages: [
          msg({ direction: "incoming", body: "Hey! Are you coming to the crypto meetup in Melbourne?", timestamp: t(3, 9, 20) }),
          msg({ direction: "outgoing", body: "Definitely! I'll bring the demo device", timestamp: t(3, 9, 35), readReceiptCount: 1 }),
          msg({ direction: "incoming", body: "Can you send me the venue map?", timestamp: t(2, 11, 0) }),
          msg({ direction: "outgoing", type: "media", body: "Venue map attached", timestamp: t(2, 11, 5), readReceiptCount: 1, attachments: [{ ...newAttachment("image/jpeg"), fileName: "venue_map.jpg", caption: "Melbourne venue" }] }),
          msg({ direction: "incoming", type: "media", timestamp: t(1, 10, 30), attachments: [{ ...newAttachment("audio/mp4"), audioDurationMs: 6000 }] }),
          msg({ direction: "incoming", type: "call", callType: "incoming", callDurationSeconds: 312, timestamp: t(1, 10, 45) }),
          msg({ direction: "incoming", body: "Are we still good for the demo this morning?", timestamp: t(0, 8, 5) }),
          msg({ direction: "outgoing", body: "On my way", timestamp: t(0, 8, 30), isDeleted: true, readReceiptCount: 1 }),
          msg({ direction: "incoming", body: "Perfect — the new build is fast!", timestamp: t(0, 9, 0) }),
        ],
      },
      {
        id: uid(),
        contactId: liam.id,
        approved: true,
        blocked: false,
        messages: [
          msg({ direction: "incoming", body: "The decentralized Snode test passed last night!", timestamp: t(4, 22, 0) }),
          msg({ direction: "outgoing", body: "Great work! 🔥", timestamp: t(4, 22, 15), readReceiptCount: 1 }),
          msg({ direction: "outgoing", type: "media", body: "Report attached", timestamp: t(2, 15, 0), readReceiptCount: 1, attachments: [{ ...newAttachment("application/pdf"), fileName: "network-report.pdf" }] }),
          msg({ direction: "incoming", type: "call", callType: "missed", timestamp: t(1, 19, 0) }),
          msg({ direction: "outgoing", body: "See you at the conference!", timestamp: t(0, 12, 0), readReceiptCount: 1 }),
        ],
      },
      {
        id: uid(),
        contactId: ava.id,
        approved: true,
        blocked: false,
        messages: [
          msg({ direction: "incoming", body: "Voice notes now have waveforms!", timestamp: t(6, 10, 0) }),
          msg({ direction: "incoming", type: "media", timestamp: t(5, 9, 0), attachments: [{ ...newAttachment("audio/mp4"), audioDurationMs: 4200 }] }),
          msg({ direction: "outgoing", body: "Sounds so clear", timestamp: t(5, 9, 10), readReceiptCount: 1 }),
          msg({ direction: "incoming", body: "Loving the new theme. Let's grab coffee before the conference", timestamp: t(0, 7, 30) }),
        ],
      },
      {
        id: uid(),
        contactId: noah.id,
        approved: true,
        blocked: false,
        messages: [
          msg({ direction: "incoming", body: "Welcome to Session! This is a demo chat 🎉", timestamp: t(8, 14, 0) }),
          msg({ direction: "outgoing", body: "Thanks! Nice to be here", timestamp: t(8, 13, 50), readReceiptCount: 1 }),
          msg({ direction: "incoming", body: "How fast is message delivery on the new network?", timestamp: t(2, 20, 0) }),
          msg({ direction: "outgoing", body: "Sub-second", timestamp: t(2, 19, 55), readReceiptCount: 1 }),
          msg({ direction: "incoming", body: "Ready to showcase?", timestamp: t(0, 16, 0), isRead: false }),
        ],
      },
    ],
  };
}
