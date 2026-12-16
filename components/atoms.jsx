"use client";

// Small shared black & white UI atoms.

export function Avatar({ contact, size = "lg" }) {
  const initials = (contact.name || "?")
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const isImg = contact.avatarMode === "upload" && contact.avatarData;
  const isUrl = contact.avatarMode === "url" && contact.avatarUrl;
  return (
    <span className={`avatar ${size === "lg" ? "lg" : ""}`}>
      {isImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`data:${contact.avatarData.contentType};base64,${contact.avatarData.base64}`} alt="" />
      ) : isUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={contact.avatarUrl} alt="" referrerPolicy="no-referrer" />
      ) : (
        initials
      )}
    </span>
  );
}

export function Seg({ value, onChange, options, title }) {
  return (
    <div className="seg" title={title}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={value === o.value ? "on" : ""}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Check({ checked, onChange, label, title }) {
  return (
    <label className="check" title={title}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result);
      resolve({ base64: s.slice(s.indexOf(",") + 1), contentType: file.type || "application/octet-stream" });
    };
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

export async function imageDims(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || 512, height: img.naturalHeight || 512 });
    img.onerror = () => resolve({ width: 512, height: 512 });
    img.src = dataUrl;
  });
}
