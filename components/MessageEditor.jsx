"use client";

import { useRef } from "react";
import { Seg, Check, fileToBase64, imageDims } from "./atoms";
import { fmtDateTime } from "@/lib/model";

const CONTENT_TYPES = [
  { value: "image/png", label: "PNG image" },
  { value: "image/jpeg", label: "JPEG image" },
  { value: "audio/mp4", label: "Voice note" },
  { value: "application/pdf", label: "PDF" },
];

function newAttachmentLike(ct) {
  return {
    id: Math.random().toString(16).slice(2),
    contentType: ct,
    fileName:
      ct === "audio/mp4"
        ? "Session-VoiceMessage.mp4"
        : ct === "application/pdf"
          ? "document.pdf"
          : `image.${ct === "image/jpeg" ? "jpg" : "png"}`,
    mode: "template",
    url: "",
    dataBase64: null,
    width: 512,
    height: 512,
    caption: "",
    isVoiceNote: ct === "audio/mp4",
    audioDurationMs: 3000,
  };
}

export default function MessageEditor({ message, onPatch, onClose, onDelete }) {
  const m = message;
  const fileRef = useRef(null);

  const patch = (p) => onPatch(m.id, p);

  const addAttachment = (ct) => {
    patch({ attachments: [...(m.attachments || []), newAttachmentLike(ct)] });
  };

  const patchAttachment = (attId, p) => {
    patch({
      attachments: m.attachments.map((a) => (a.id === attId ? { ...a, ...p } : a)),
    });
  };

  const removeAttachment = (attId) => {
    patch({ attachments: m.attachments.filter((a) => a.id !== attId) });
  };

  const onPickFile = async (att, file) => {
    if (!file) return;
    const { base64, contentType } = await fileToBase64(file);
    const p = {
      mode: "upload",
      dataBase64: base64,
      contentType: att.contentType.startsWith("image/") && contentType.startsWith("image/")
        ? contentType
        : att.contentType,
      fileName: file.name,
    };
    if (att.contentType.startsWith("image/")) {
      const dims = await imageDims(`data:${contentType};base64,${base64}`);
      p.width = dims.width;
      p.height = dims.height;
    }
    patchAttachment(att.id, p);
  };

  return (
    <div className="editor">
      <div className="row">
        <Seg
          value={m.direction}
          onChange={(v) => patch({ direction: v })}
          options={[
            { value: "incoming", label: "Incoming" },
            { value: "outgoing", label: "Outgoing" },
          ]}
        />
        <Seg
          value={m.type}
          onChange={(v) =>
            patch({ type: v })
          }
          options={[
            { value: "text", label: "Text" },
            { value: "media", label: "Media" },
            { value: "call", label: "Call" },
          ]}
        />
        <span className="label" style={{ marginLeft: "auto" }}>
          editing message
        </span>
        <button type="button" className="btn btn-ghost" onClick={() => onDelete(m.id)} title="Delete message">
          Delete
        </button>
        <button type="button" className="btn" onClick={onClose} title="Done editing">
          Done
        </button>
      </div>

      {m.type === "text" && (
        <div className="row">
          <textarea
            className="field grow"
            placeholder="Message text"
            value={m.body}
            onChange={(e) => patch({ body: e.target.value })}
          />
        </div>
      )}

      {m.type === "call" && (
        <>
          <div className="row">
            <span className="label">call kind</span>
            <Seg
              value={m.callType}
              onChange={(v) => patch({ callType: v })}
              options={[
                { value: "incoming", label: "Incoming" },
                { value: "outgoing", label: "Outgoing" },
                { value: "missed", label: "Missed" },
              ]}
            />
            {m.callType !== "missed" && (
              <>
                <span className="label">duration</span>
                <input
                  className="field"
                  style={{ width: 90 }}
                  type="number"
                  min="0"
                  value={m.callDurationSeconds}
                  onChange={(e) => patch({ callDurationSeconds: Number(e.target.value) })}
                />
                <span className="label">sec</span>
              </>
            )}
          </div>
        </>
      )}

      {m.type === "media" && (
        <>
          <div className="row">
            <span className="label">text with media</span>
            <input
              className="field grow"
              placeholder="Optional caption / body"
              value={m.body}
              onChange={(e) => patch({ body: e.target.value })}
            />
          </div>
          <div className="att-list">
            {m.attachments.map((a) => (
              <div className="att-card" key={a.id}>
                <div className="row">
                  <select
                    className="field"
                    style={{ width: "auto" }}
                    value={a.contentType}
                    onChange={(e) => {
                      const ct = e.target.value;
                      patchAttachment(a.id, {
                        contentType: ct,
                        isVoiceNote: ct === "audio/mp4",
                        fileName: newAttachmentLike(ct).fileName,
                      });
                    }}
                  >
                    {CONTENT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  <input
                    className="field grow"
                    placeholder="File name"
                    value={a.fileName}
                    onChange={(e) => patchAttachment(a.id, { fileName: e.target.value })}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => removeAttachment(a.id)}
                    title="Remove attachment"
                  >
                    ✕
                  </button>
                </div>
                <div className="row">
                  <span className="label">source</span>
                  <Seg
                    value={a.mode}
                    onChange={(v) => patchAttachment(a.id, { mode: v })}
                    options={[
                      { value: "template", label: "Sample" },
                      { value: "upload", label: "Upload" },
                      { value: "url", label: "URL" },
                    ]}
                  />
                  {a.mode === "upload" && (
                    <>
                      <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
                        Choose file
                      </button>
                      <input
                        ref={fileRef}
                        className="file-hidden"
                        type="file"
                        accept={a.contentType}
                        onChange={(e) => {
                          onPickFile(a, e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </>
                  )}
                  {a.mode === "url" && (
                    <input
                      className="field grow"
                      placeholder="https://… (referenced, not embedded)"
                      value={a.url}
                      onChange={(e) => patchAttachment(a.id, { url: e.target.value })}
                    />
                  )}
                </div>
                {a.contentType.startsWith("image/") && a.mode !== "url" && (
                  <div className="row">
                    <span className="label">size</span>
                    <input
                      className="field"
                      style={{ width: 80 }}
                      type="number"
                      min="1"
                      value={a.width}
                      onChange={(e) => patchAttachment(a.id, { width: Number(e.target.value) })}
                    />
                    <span>×</span>
                    <input
                      className="field"
                      style={{ width: 80 }}
                      type="number"
                      min="1"
                      value={a.height}
                      onChange={(e) => patchAttachment(a.id, { height: Number(e.target.value) })}
                    />
                  </div>
                )}
                {(a.isVoiceNote || a.contentType === "audio/mp4") && (
                  <div className="row">
                    <span className="label">voice note</span>
                    <input
                      className="field"
                      style={{ width: 100 }}
                      type="number"
                      min="0"
                      step="0.1"
                      value={(a.audioDurationMs || 0) / 1000}
                      onChange={(e) => patchAttachment(a.id, { audioDurationMs: Math.round(Number(e.target.value) * 1000) })}
                    />
                    <span className="label">sec</span>
                  </div>
                )}
                <div className="row">
                  <span className="label">caption</span>
                  <input
                    className="field grow"
                    placeholder="Attachment caption"
                    value={a.caption}
                    onChange={(e) => patchAttachment(a.id, { caption: e.target.value })}
                  />
                </div>
              </div>
            ))}
            <div className="row">
              <button type="button" className="btn" onClick={() => addAttachment("image/png")}>
                + Image
              </button>
              <button type="button" className="btn" onClick={() => addAttachment("audio/mp4")}>
                + Voice note
              </button>
              <button type="button" className="btn" onClick={() => addAttachment("application/pdf")}>
                + PDF
              </button>
            </div>
          </div>
        </>
      )}

      <div className="row">
        <span className="label">sent</span>
        <input
          className="field"
          style={{ width: 200 }}
          type="datetime-local"
          value={toLocal(m.timestamp)}
          onChange={(e) => patch({ timestamp: e.target.value ? new Date(e.target.value).getTime() : m.timestamp })}
        />
        <span className="label" style={{ marginLeft: "auto" }}>
          {fmtDateTime(m.timestamp)}
        </span>
      </div>

      <div className="row">
        <Check checked={m.isRead} onChange={(v) => patch({ isRead: v })} label="Read" title="isRead flag" />
        {m.direction === "outgoing" && (
          <span className="row" style={{ gap: 6 }}>
            <span className="label">read receipts</span>
            <input
              className="field"
              style={{ width: 60 }}
              type="number"
              min="0"
              value={m.readReceiptCount}
              onChange={(e) => patch({ readReceiptCount: Number(e.target.value) })}
            />
          </span>
        )}
        <Check checked={m.isDeleted} onChange={(v) => patch({ isDeleted: v })} label="Deleted" title="isDeleted flag" />
      </div>
    </div>
  );
}

function toLocal(ms) {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
