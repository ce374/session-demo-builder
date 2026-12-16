"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ChatPanel from "@/components/ChatPanel";
import ContactsPage from "@/components/ContactsPage";
import { Avatar } from "@/components/atoms";
import { seedDocument, uid, newContact, toLocalInput, fromLocalInput } from "@/lib/model";

const STORAGE_KEY = "session-demo-builder-v1";

function loadDoc() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.contacts) && Array.isArray(parsed.chats)) return parsed;
    }
  } catch {}
  return seedDocument();
}

export default function Home() {
  // doc is null during SSR; seeded/loaded once on the client
  const [doc, setDoc] = useState(null);
  const [activeChatId, setActiveChatId] = useState(null);
  const [tab, setTab] = useState("chats"); // chats | contacts
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    setDoc(loadDoc());
  }, []);

  // persist on every change
  const update = useCallback((fn) => {
    setDoc((prev) => {
      const next = fn(prev);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const activeChat = useMemo(
    () => (doc ? doc.chats.find((c) => c.id === activeChatId) || doc.chats[0] || null : null),
    [doc, activeChatId]
  );
  const contactById = useMemo(
    () => new Map((doc ? doc.contacts : []).map((c) => [c.id, c])),
    [doc]
  );
  const activeContact = activeChat ? contactById.get(activeChat.contactId) : null;

  // ---------- mutations ----------

  const addChat = useCallback(
    (contactId) => {
      const id = uid();
      update((prev) => ({
        ...prev,
        chats: [...prev.chats, { id, contactId, approved: true, blocked: false, messages: [] }],
      }));
      setActiveChatId(id);
      setTab("chats");
    },
    [update]
  );

  const deleteChat = useCallback(
    (chatId) => {
      update((prev) => ({ ...prev, chats: prev.chats.filter((c) => c.id !== chatId) }));
    },
    [update]
  );

  const addMessage = useCallback(
    (chatId, msg) => {
      update((prev) => ({
        ...prev,
        chats: prev.chats.map((c) => (c.id === chatId ? { ...c, messages: [...c.messages, msg] } : c)),
      }));
    },
    [update]
  );

  const patchMessage = useCallback(
    (chatId, msgId, p) => {
      update((prev) => ({
        ...prev,
        chats: prev.chats.map((c) =>
          c.id === chatId
            ? { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...p } : m)) }
            : c
        ),
      }));
    },
    [update]
  );

  const deleteMessage = useCallback(
    (chatId, msgId) => {
      update((prev) => ({
        ...prev,
        chats: prev.chats.map((c) =>
          c.id === chatId ? { ...c, messages: c.messages.filter((m) => m.id !== msgId) } : c
        ),
      }));
    },
    [update]
  );

  const addContact = useCallback(
    (c) => {
      update((prev) => ({ ...prev, contacts: [...prev.contacts, c] }));
    },
    [update]
  );

  const patchContact = useCallback(
    (cid, p) => {
      update((prev) => ({
        ...prev,
        contacts: prev.contacts.map((c) => (c.id === cid ? { ...c, ...p } : c)),
      }));
    },
    [update]
  );

  const deleteContact = useCallback(
    (cid) => {
      update((prev) => ({
        ...prev,
        contacts: prev.contacts.filter((c) => c.id !== cid),
        chats: prev.chats.filter((c) => c.contactId !== cid),
      }));
    },
    [update]
  );

  // ---------- export ----------

  const download = async () => {
    setErr("");
    setBusy(true);
    try {
      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doc }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `export failed (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "session-demo-chats.zip";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setErr(String(e.message || e));
    } finally {
      setBusy(false);
    }
  };

  const totalMessages = doc ? doc.chats.reduce((n, c) => n + c.messages.length, 0) : 0;

  if (!doc) {
    return (
      <div className="app">
        <header className="topbar">
          <span className="title">SESSION DEMO BUILDER</span>
        </header>
        <div className="empty" style={{ flex: 1 }}>loading…</div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <span className="title">SESSION DEMO BUILDER</span>
        <span className="label">
          {doc.contacts.length} contacts · {doc.chats.length} chats · {totalMessages} messages
        </span>
        <span style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <span className="label">exported at</span>
          <input
            className="field"
            style={{ width: 190 }}
            type="datetime-local"
            value={toLocalInput(doc.exportedAt)}
            onChange={(e) =>
              update((prev) => ({ ...prev, exportedAt: fromLocalInput(e.target.value) }))
            }
          />
          <button type="button" className="btn btn-solid" onClick={download} disabled={busy}>
            {busy ? "Building…" : "Download zip"}
          </button>
        </span>
      </header>

      {err && (
        <div style={{ padding: "6px 12px", borderBottom: "1px solid var(--line)", fontSize: 11 }}>
          {err}
        </div>
      )}

      <main className="main">
        {tab === "chats" ? (
          <>
            <aside className="side">
              <div className="side-head">
                <span className="label" style={{ marginRight: "auto" }}>
                  chats
                </span>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    if (doc.contacts.length === 0) {
                      const c = newContact();
                      addContact(c);
                      addChat(c.id);
                    } else {
                      addChat(doc.contacts[0].id);
                    }
                  }}
                  title="New chat"
                >
                  + Chat
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setTab("contacts")}>
                  Contacts
                </button>
              </div>
              <div className="side-list">
                {doc.chats.length === 0 && (
                  <div className="empty" style={{ padding: 20 }}>
                    <span className="label">no chats yet</span>
                  </div>
                )}
                {doc.chats.map((ch) => {
                  const ct = contactById.get(ch.contactId);
                  if (!ct) return null;
                  const on = activeChat && activeChat.id === ch.id;
                  const last = [...ch.messages].sort((a, b) => b.timestamp - a.timestamp)[0];
                  return (
                    <button
                      type="button"
                      key={ch.id}
                      className={"chat-item" + (on ? " on" : "")}
                      onClick={() => setActiveChatId(ch.id)}
                      title={ct.name}
                    >
                      <Avatar contact={ct} size="sm" />
                      <span style={{ display: "flex", flexDirection: "column", minWidth: 0, flex: 1 }}>
                        <span className="ci-name">{ct.name}</span>
                        <span className="ci-sub">
                          {ch.blocked
                            ? "blocked"
                            : last
                              ? last.type === "call"
                                ? "call"
                                : last.body || (last.attachments && last.attachments.length
                                  ? last.attachments[0].fileName
                                  : "media")
                              : `${ch.messages.length} messages`}
                        </span>
                      </span>
                      {ch.messages.length > 0 && (
                        <span className="label" style={{ opacity: 0.7 }}>
                          {ch.messages.length}
                        </span>
                      )}
                      <span
                        className="icon-btn"
                        title="Delete chat"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteChat(ch.id);
                        }}
                      >
                        ✕
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>
            <ChatPanel
              chat={activeChat}
              contact={activeContact || { name: "?", sessionId: "" }}
              onAddMessage={addMessage}
              onPatchMessage={patchMessage}
              onDeleteMessage={deleteMessage}
            />
          </>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
            <div className="side-head">
              <span className="label" style={{ marginRight: "auto" }}>
                contacts
              </span>
              <button type="button" className="btn btn-ghost" onClick={() => setTab("chats")}>
                ← Chats
              </button>
            </div>
            <ContactsPage
              contacts={doc.contacts}
              chats={doc.chats}
              onPatchContact={patchContact}
              onAddContact={addContact}
              onDeleteContact={deleteContact}
              onAddChat={addChat}
            />
          </div>
        )}
      </main>
    </div>
  );
}
