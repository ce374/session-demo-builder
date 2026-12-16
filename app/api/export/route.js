import { buildBackupZip } from "@/lib/exporter";

// POST /api/export  { doc }  ->  session-demo-chats.zip
export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid JSON body" }, { status: 400 });
  }
  const doc = body && body.doc;
  if (!doc || !Array.isArray(doc.contacts) || !Array.isArray(doc.chats)) {
    return Response.json({ error: "doc with contacts and chats required" }, { status: 400 });
  }
  let zipBuffer;
  try {
    zipBuffer = buildBackupZip(doc);
  } catch (e) {
    return Response.json({ error: "build failed: " + e.message }, { status: 500 });
  }
  return new Response(new Uint8Array(zipBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="session-demo-chats.zip"',
      "Content-Length": String(zipBuffer.length),
    },
  });
}
