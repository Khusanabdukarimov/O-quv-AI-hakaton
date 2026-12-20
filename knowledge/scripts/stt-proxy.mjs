import { createServer } from "node:http";
import { readFile, writeFile, unlink, mkdir } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
const run = promisify(execFile);
const PORT = Number(process.env.STT_PORT || 4041);
const KEY = process.env.STT_KEY_FILE || join(homedir(), ".hermes/credentials/openrouter-stt.txt");
const CACHE = join(homedir(), ".hermes/state/stt-cache");
const MODEL = "google/gemini-3.7-flash";            // OpenRouter'dagi Gemini Flash
const FLEX = process.env.STT_TIER === "flex";      // 3-qoida: −50%, lekin sekinroq bo'lishi mumkin
const PROMPT =
  "Transcribe the attached audio. The speaker is Uzbek; audio may mix Uzbek, Russian, and English.\n\nRules:\n" +
  "- Write exactly what was said, clean verbatim (no fillers like umm, ahh). Transcribe, never paraphrase.\n" +
  "- NEVER swap a word for a different one. If the speaker said an Uzbek word, keep that exact Uzbek word.\n" +
  "- Only when the speaker ACTUALLY pronounced a Russian or English word, write it in that language and spelling.\n" +
  "- Never output square brackets, tags, or markup. If a word is unclear, write the most likely word.\n" +
  "- If the transcript runs longer than about four sentences, break it into short paragraphs.\n" +
  "- Output plain text only. No timestamps, no speaker labels, no commentary, no summary.";
const log = (...a) => console.log(new Date().toISOString(), ...a);

async function toMp3(buf) {                         // 4-qoida: mono 16 kHz
  const id = Date.now() + Math.random().toString(36).slice(2);
  const i = join(tmpdir(), `in-${id}`), o = join(tmpdir(), `out-${id}.mp3`);
  await writeFile(i, buf);
  try {
    await run("ffmpeg", ["-y", "-loglevel", "error", "-i", i, "-ar", "16000", "-ac", "1", "-q:a", "4", o]);
    return await readFile(o);
  } finally { unlink(i).catch(()=>{}); unlink(o).catch(()=>{}); }
}
function fileFrom(body, boundary) {                 // multipart'dan "file" qismini ajratish
  const sep = Buffer.from("--" + boundary);
  let pos = 0;
  while ((pos = body.indexOf(sep, pos)) !== -1) {
    const next = body.indexOf(sep, pos + sep.length); if (next === -1) break;
    const part = body.subarray(pos + sep.length, next);
    const h = part.indexOf("\r\n\r\n");
    if (/name="file"/.test(part.subarray(0, h).toString())) return part.subarray(h + 4, part.length - 2);
    pos = next;
  }
}
async function ask1(mp3, prompt, v = {}) {
  const body = { model: v.model || MODEL, max_tokens: 8000, usage: { include: true },                 // 5-qoida
    ...(v.noReasoning ? {} : { reasoning: { effort: "minimal", exclude: true } }), // 1-qoida: "o'ylash" pulini to'lamaymiz
    ...(v.provider ? { provider: v.provider } : {}),
    messages: [{ role: "user", content: [
      { type: "text", text: prompt },
      { type: "input_audio", input_audio: { data: mp3.toString("base64"), format: "mp3" } } ] }] };
  const key = (await readFile(KEY, "utf8")).trim();
  const send = async (flex) => {
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), flex ? 30000 : 180000);
    try {
      const r = await fetch("https://openrouter.ai/api/v1/chat/completions", { method: "POST", signal: ac.signal,
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key, "X-Title": "my-stt" },
        body: JSON.stringify(flex && !v.provider ? { ...body, provider: { order: ["google-ai-studio/flex", "google-vertex/global/flex"], allow_fallbacks: true } } : body) });
      if (!r.ok) throw new Error(`OpenRouter ${r.status}: ${(await r.text()).slice(0, 200)}`);
      return r.json();
    } finally { clearTimeout(t); }
  };
  let j;
  if (FLEX) { try { j = await send(true); } catch (e) { log("flex band, oddiy tarifga o'tdim:", e.message); j = await send(false); } }
  else j = await send(false);
  const m = j.choices?.[0]?.message ?? {};
  const text = (m.content || m.reasoning || "").trim();     // ba'zan matn "reasoning"da keladi
  log(`tokens in=${j.usage?.prompt_tokens} out=${j.usage?.completion_tokens} cost=$${j.usage?.cost ?? "?"}`);
  return { text, finish: j.choices?.[0]?.finish_reason };
}
const SHORT_PROMPT = "Transcribe the attached audio verbatim. The speaker is Uzbek; audio may mix Uzbek, Russian and English. Plain text only.";
// Gemini ba'zan oddiy ovozni ham "SAFETY" deb bloklaydi (soxta signal). Bunday xato yoki 429/5xx bo'lsa,
// boshqa yo'l bilan qayta urinamiz: AI Studio provayderi, qisqa prompt, reasoning parametrisiz.
const AI_STUDIO = { order: ["google-ai-studio"], allow_fallbacks: true };
const VARIANTS = [
  {},                                                         // gemini-3.7-flash, odatiy
  { provider: AI_STUDIO },                                    // boshqa Google serveri
  { short: true },                                            // qisqa ko'rsatma
  { short: true, noReasoning: true, provider: AI_STUDIO },
  { model: "google/gemini-3.8-flash", short: true, provider: AI_STUDIO },   // zaxira modellar
  { model: "google/gemini-3.6-flash", short: true },
];
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ask(mp3, prompt) {
  let last;
  for (const [round, wait] of [0, 5000, 20000].entries()) {   // butun zanjir 3 marta: darhol, 5s, 20s keyin
    if (wait) { log(`hamma yo'l xato berdi, ${wait / 1000}s kutib qayta (${round + 1}/3)`); await sleep(wait); }
    try { return await askChain(mp3, prompt); } catch (e) { last = e; if (!retryable(e)) throw e; }
  }
  throw last;
}
const retryable = e => /OpenRouter (403|408|429|5\d\d)|abort|fetch failed|ECONN|ETIMEDOUT|ENOTFOUND|socket/i.test(e.message);
async function askChain(mp3, prompt) {
  let last;
  for (const [i, v] of VARIANTS.entries()) {
    try {
      const p = v.short ? (prompt.includes("already transcribed") ? SHORT_PROMPT + prompt.slice(prompt.indexOf("\n\nThe beginning")) : SHORT_PROMPT) : prompt;
      return await ask1(mp3, p, v);
    } catch (e) {
      last = e;
      if (!retryable(e)) throw e;
      log(`urinish ${i + 1}/${VARIANTS.length} xato: ${e.message.slice(0, 120)} — boshqa yo'l bilan qayta`);
    }
  }
  throw last;
}
async function transcribe(mp3) {
  let text = "", finish;
  for (let t = 0; t < 3 && !text; t++) {           // bo'sh javob — qaytadan so'raymiz
    ({ text, finish } = await ask(mp3, PROMPT));
    if (!text) log(`bo'sh javob (${finish}), qayta ${t + 1}/3`);
  }
  if (!text) throw new Error("Gemini bu audioni o'girmadi");
  // Gemini ba'zan matnni yarmida to'xtatadi (finish = content_filter / length) — bu normal holat,
  // bizda ~30% ovozlarda bo'ladi. Shunda boshlangan matnni berib, "davomini yoz" deymiz.
  for (let i = 0; finish && finish !== "stop" && i < 3; i++) {
    log(`kesildi (${finish}) ${text.length} belgida, davom ettiryapman ${i + 1}/3`);
    const r = await ask(mp3, PROMPT + `\n\nThe beginning is already transcribed as:\n"${text}"\nOutput ONLY the rest of the transcript that comes after that beginning, same rules.`);
    if (r.text) { text += " " + r.text; finish = r.finish; } else finish = finish || "empty";
  }
  return { text, complete: !finish || finish === "stop" };
}
createServer((req, res) => {
  const chunks = []; req.on("data", c => chunks.push(c));
  req.on("end", async () => {
    const reply = (code, obj) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); };
    if (req.method === "GET") return reply(200, { ok: true, model: MODEL });
    try {
      const b = /boundary=([^;]+)/.exec(req.headers["content-type"] || "")?.[1];
      const audio = b && fileFrom(Buffer.concat(chunks), b);
      if (!audio) return reply(400, { error: "audio fayl topilmadi" });
      const hash = createHash("sha256").update(audio).digest("hex");   // 2-qoida: kesh
      const cf = join(CACHE, hash + ".json");
      try { const c = JSON.parse(await readFile(cf, "utf8")); log("kesh: API chaqirilmadi"); return reply(200, { text: c.text }); } catch {}
      const { text, complete } = await transcribe(await toMp3(audio));
      if (complete) { await mkdir(CACHE, { recursive: true }); await writeFile(cf, JSON.stringify({ text, at: new Date().toISOString() })); }
      reply(200, { text });
    } catch (e) { log("XATO:", e.message); reply(500, { error: /402/.test(e.message) ? "OpenRouter hisobida pul tugagan (402) — https://openrouter.ai/credits" : "Ovozni o'girib bo'lmadi, barcha zaxira yo'llar ham xato berdi: " + e.message.slice(0, 200) }); }
  });
}).listen(PORT, "127.0.0.1", () => log(`stt-proxy :${PORT}${FLEX ? " (flex)" : ""}`));
