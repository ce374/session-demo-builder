"use client";

import { useRef } from "react";
import { Avatar, Seg, Check, fileToBase64 } from "./atoms";
import { uid, newContact } from "@/lib/model";

export default function ContactsPage({ contacts, chats, onPatchContact, onAddContact, onDeleteContact, onAddChat }) {
  const fileRef = useRef(null);
  const targetRef = useRef(null);

  const pickAvatar = async (file) => {
    if (!file || !targetRef.current) return;
    const { base64, contentType } = await fileToBase64(file);
    const ct = contentType.startsWith("image/") ? contentType : "image/png";
    onPatchContact(targetRef.current, { avatarMode: "upload", avatarData: { base64, contentType: ct } });
  };

  const chatCount = (cid) => chats.filter((c) => c.contactId === cid).length;

  return (
    <div className="page">
      <div className="row" style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <span className="label">contacts</span>
        <span className="label" style={{ marginLeft: "auto" }}>
          {contacts.length} total
        </span>
        <button
          type="button"
          className="btn btn-solid"
          onClick={() => {
            const c = { ...newContact(), id: uid() };
            onAddContact(c);
          }}
        >
          + Contact
        </button>
      </div>

      <div className="contact-grid">
        {contacts.map((c) => (
          <div className="contact-card" key={c.id}>
            <div className="head">
              <Avatar contact={c} />
              <span className="name">{c.name}</span>
              <button
                type="button"
                className="btn btn-ghost del"
                onClick={() => onDeleteContact(c.id)}
                title="Delete contact and their chats"
              >
                ✕
              </button>
            </div>
            <div className="row">
              <span className="label" style={{ width: 40 }}>
                name
              </span>
              <input
                className="field"
                value={c.name}
                onChange={(e) => onPatchContact(c.id, { name: e.target.value })}
              />
            </div>
            <div className="row">
              <span className="label" style={{ width: 40 }}>
                nick
              </span>
              <input
                className="field"
                placeholder="nickname"
                value={c.nickname}
                onChange={(e) => onPatchContact(c.id, { nickname: e.target.value })}
              />
            </div>
            <div className="row">
              <span className="label" style={{ width: 40 }}>
                avatar
              </span>
              <Seg
                value={c.avatarMode}
                onChange={(v) => onPatchContact(c.id, { avatarMode: v })}
                options={[
                  { value: "initials", label: "Initials" },
                  { value: "upload", label: "Upload" },
                  { value: "url", label: "URL" },
                ]}
              />
              {c.avatarMode === "upload" && (
                <>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      targetRef.current = c.id;
                      fileRef.current?.click();
                    }}
                  >
                    Choose image
                  </button>
                  {c.avatarData && <span className="label">embedded</span>}
                </>
              )}
              {c.avatarMode === "url" && (
                <input
                  className="field grow"
                  placeholder="https://…"
                  value={c.avatarUrl}
                  onChange={(e) => onPatchContact(c.id, { avatarUrl: e.target.value })}
                />
              )}
            </div>
            <div className="row">
              <Check
                checked={c.approved}
                onChange={(v) => onPatchContact(c.id, { approved: v })}
                label="Approved"
                title="approved"
              />
              <Check
                checked={c.approvedMe}
                onChange={(v) => onPatchContact(c.id, { approvedMe: v })}
                label="Approved me"
                title="approvedMe"
              />
            </div>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span className="label">
                id {c.sessionId.slice(0, 10)}… · {chatCount(c.id)} chat{chatCount(c.id) === 1 ? "" : "s"}
              </span>
              {chatCount(c.id) === 0 && (
                <button type="button" className="btn" onClick={() => onAddChat(c.id)}>
                  + Chat
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <input
        ref={fileRef}
        className="file-hidden"
        type="file"
        accept="image/*"
        onChange={(e) => {
          pickAvatar(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
