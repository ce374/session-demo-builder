"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import MessageEditor from "./MessageEditor";
import { Avatar } from "./atoms";
import { fmtTime, fmtDate, sameDay, fmtDuration, uid } from "@/lib/model";

const CALL_ICON = { incoming: "↙", outgoing: "↗", missed: "✕" };

function Bubble({ m, selected, onSelect }) {
  const cls = ["msg", m.direction === "outgoing" ? "out" : "in"];
  if (m.isDeleted) cls.push("deleted");
  if (!m.isRead) cls.push("unread");
  if (selected) cls.push("sel");

  const ticks = m.direction === "outgoing" && m.readReceiptCount > 0 ? " ✓".repeat(Math.min(2, m.readReceiptCount)) : "";

  return (
    <div className={cls.join(" ")} onClick={() => onSelect(m.id)}>
      {m.type === "call" ? (
        <div className="bubble call-bubble">
          <span className="call-ico">{CALL_ICON[m.callType] || "↙"}</span>
          <span>
            {m.callType === "missed"
              ? "Missed call"
              : `${m.callType === "outgoing" ? "Outgoing" : "Incoming"} call · ${fmtDuration(m.callDurationSeconds)}`}
          </span>
        </div>
      ) : (
        <div className="bubble">
          {m.isDeleted ? (
            <em>This message was deleted</em>
          ) : (
            <>
              {m.body && <div>{m.body}</div>}
              {(m.attachments || []).map((a) => (
                <div className="att-chip" key={a.id}>
                  <span>
                    {a.contentType === "application/pdf"
                      ? "▦"
                      : a.contentType === "audio/mp4"
                        ? "◉"
                        : "▣"}
                  </span>
                  <span>{a.fileName}</span>
                  {a.isVoiceNote || a.contentType === "audio/mp4" ? (
                    <span style={{ opacity: 0.7 }}>· {fmtDuration((a.audioDurationMs || 0) / 1000)}</span>
                  ) : null}
                </div>
              ))}
            </>
          )}
        </div>
      )}
      <div className="meta">
        <span>{fmtTime(m.timestamp)}</span>
        {!m.isRead && <span>unread</span>}
        {m.isDeleted && <span>deleted</span>}
        {ticks && <span className="ticks">{ticks}</span>}
      </div>
    </div>
  );
}

export default function ChatPanel({ chat, contact, onPatchMessage, onAddMessage, onDeleteMessage }) {
  const [selectedId, setSelectedId] = useState(null);
  const streamRef = useRef(null);

  const sorted = useMemo(
    () => [...(chat?.messages || [])].sort((a, b) => a.timestamp - b.timestamp),
    [chat]
  );

  useEffect(() => {
    setSelectedId(null);
  }, [chat?.id]);

  const selected = sorted.find((m) => m.id === selectedId) || null;

  const add = (direction) => {
    const id = uid();
    onAddMessage(chat.id, { ...newMessageLike(direction), id });
    setSelectedId(id);
  };

  const scrollToEnd = () => {
    if (streamRef.current) streamRef.current.scrollTop = streamRef.current.scrollHeight;
  };

  if (!chat) {
    return (
      <section className="chat">
        <div className="empty">
          <span>No chat selected</span>
        </div>
      </section>
    );
  }

  return (
    <section className="chat">
      <header className="chat-head">
        <Avatar contact={contact} />
        <div style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
          <span className="who">
            {contact.name}
            {contact.nickname ? ` (${contact.nickname})` : ""}
          </span>
          <span className="sid">{contact.sessionId}</span>
        </div>
        <span style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
          <span className="label">{sorted.length} messages</span>
        </span>
        <button type="button" className="btn" onClick={() => add("incoming")}>
          + Incoming
        </button>
        <button type="button" className="btn" onClick={() => add("outgoing")}>
          + Outgoing
        </button>
      </header>

      <div className="stream" ref={streamRef}>
        {sorted.length === 0 ? (
          <div className="empty">
            <span>Empty chat</span>
            <span className="label">add a message below</span>
          </div>
        ) : (
          sorted.map((m, i) => (
            <div key={m.id} style={{ display: "contents" }}>
              {(i === 0 || !sameDay(sorted[i - 1].timestamp, m.timestamp)) && (
                <div className="day-sep">{fmtDate(m.timestamp)}</div>
              )}
              <Bubble m={m} selected={m.id === selectedId} onSelect={(id) => setSelectedId(id === selectedId ? null : id)} />
            </div>
          ))
        )}
      </div>

      {selected ? (
        <MessageEditor
          message={selected}
          onPatch={onPatchMessage.bind(null, chat.id)}
          onClose={() => setSelectedId(null)}
          onDelete={(id) => {
            onDeleteMessage(chat.id, id);
            setSelectedId(null);
          }}
        />
      ) : (
        <div className="editor">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <span className="label">select a message to edit · or add one</span>
            <span style={{ display: "flex", gap: 6 }}>
              <button type="button" className="btn" onClick={() => add("incoming")}>
                + Incoming
              </button>
              <button type="button" className="btn" onClick={() => add("outgoing")}>
                + Outgoing
              </button>
            </span>
          </div>
        </div>
      )}
    </section>
  );
}

function newMessageLike(direction) {
  return {
    id: uid(),
    direction,
    type: "text",
    body: "",
    timestamp: Date.now(),
    isRead: true,
    readReceiptCount: 0,
    isDeleted: false,
    callType: "incoming",
    callDurationSeconds: 0,
    attachments: [],
  };
}
