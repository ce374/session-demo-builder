// Server-only zip builder for the session-demo-backup format (v2).
// Mirrors the example zip: backup.json + media/NNNN.ext + avatars/name.png

import AdmZip from "adm-zip";
import { TEMPLATES } from "../data/templates";

const attachmentBytes = (att) => {
  if (att.mode === "upload" && att.dataBase64) {
    return Buffer.from(att.dataBase64, "base64");
  }
  // template mode (or url mode without a url): embed the built-in sample bytes
  const key =
    att.contentType === "application/pdf" ? "pdf" : att.contentType === "audio/mp4" ? "audio" : "image/png";
  return Buffer.from(TEMPLATES[key], "base64");
};

const attachmentHasLocalFile = (att) => !(att.mode === "url" && att.url);

// Build the complete zip. doc = { exportedAt, contacts[], chats[] }
// chats reference contacts by contactId. Returns an adm-zip Buffer.
export function buildBackupZip(doc) {
  const zip = new AdmZip();

  const usedMedia = Object.create(null);
  const mediaFiles = [];
  const avatarFiles = [];

  const mediaExt = (att) => {
    const map = { "image/jpeg": "jpg", "image/png": "png", "audio/mp4": "m4a", "application/pdf": "pdf" };
    return map[att.contentType] || "bin";
  };

  const claimMediaPath = (att, idx) => {
    const ext = mediaExt(att);
    let n = idx + 1;
    let name = String(n).padStart(4, "0") + "." + ext;
    while (usedMedia[name]) {
      n += 1;
      name = String(n).padStart(4, "0") + "." + ext;
    }
    usedMedia[name] = true;
    return "media/" + name;
  };

  const exportAttachments = (attachments) =>
    (attachments || []).map((att) => {
      if (att.mode === "url" && att.url) {
        // CDN-style reference: no local file, exactly like the example's remote avatars
        return { contentType: att.contentType, fileName: att.fileName };
      }
      const local = claimMediaPath(att, mediaFiles.length);
      mediaFiles.push({ zipPath: local, buffer: attachmentBytes(att) });
      const out = {
        contentType: att.contentType,
        fileName: att.fileName,
        local,
      };
      if (att.contentType.startsWith("image/")) {
        out.width = att.width || 512;
        out.height = att.height || 512;
      }
      if (att.caption) out.caption = att.caption;
      if (att.contentType === "audio/mp4" || att.isVoiceNote) {
        out.isVoiceNote = true;
        out.audioDurationMs = Math.max(0, Math.round(att.audioDurationMs || 0));
      }
      return out;
    });

  const contactById = new Map(doc.contacts.map((c) => [c.id, c]));

  const contacts = doc.contacts.map((c) => {
    const out = {
      sessionId: c.sessionId,
      name: c.name,
      approved: !!c.approved,
      approvedMe: !!c.approvedMe,
    };
    if (c.nickname) out.nickname = c.nickname;
    if (c.avatarMode === "upload" && c.avatarData) {
      const ext = c.avatarData.contentType === "image/jpeg" ? "jpg" : "png";
      const path = `avatars/${slugName(c.name)}.${ext}`;
      avatarFiles.push({ zipPath: path, buffer: Buffer.from(c.avatarData.base64, "base64") });
      out.profilePictureLocal = path;
    } else if (c.avatarMode === "url" && c.avatarUrl) {
      out.profilePictureIsCdn = true;
      out.profilePictureUrl = c.avatarUrl;
    }
    return out;
  });

  const chats = doc.chats
    .map((ch) => {
      const contact = contactById.get(ch.contactId);
      if (!contact) return null;
      const messages = [...ch.messages]
        .sort((a, b) => a.timestamp - b.timestamp)
        .map((m) => {
          const out = {
            direction: m.direction,
            type: m.type === "call" ? "text" : m.type, // calls are encoded as text + callType
            timestamp: m.timestamp,
          };
          if (m.type === "media") {
            if (m.body) out.body = m.body;
            const atts = exportAttachments(m.attachments);
            if (atts.length) out.attachments = atts;
          } else if (m.type === "call") {
            out.body = null;
            out.callType = m.callType; // incoming | outgoing | missed
            if (m.callType !== "missed") {
              out.callDurationSeconds = Math.max(0, Math.round(m.callDurationSeconds || 0));
            }
          } else {
            out.body = m.body;
          }
          if (m.isRead) out.isRead = true;
          if (m.direction === "outgoing" && m.readReceiptCount > 0) {
            out.isRead = m.isRead !== false;
            out.readReceiptCount = Math.round(m.readReceiptCount);
          }
          if (m.isDeleted) out.isDeleted = true;
          return out;
        });
      return {
        sessionId: contact.sessionId,
        approved: ch.approved !== false,
        blocked: !!ch.blocked,
        messages,
      };
    })
    .filter(Boolean);

  const backup = {
    format: "session-demo-backup",
    version: 2,
    exportedAt: Math.round(doc.exportedAt || Date.now()),
    device: {},
    contacts,
    chats,
  };

  zip.addFile("backup.json", Buffer.from(JSON.stringify(backup, null, 1), "utf8"));
  for (const f of mediaFiles) zip.addFile(f.zipPath, f.buffer);
  for (const f of avatarFiles) zip.addFile(f.zipPath, f.buffer);

  return zip.toBuffer();
}

function slugName(s) {
  return (
    (s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 16) || "user"
  );
}
