import dotenv from 'dotenv'

export async function hexToText(hex, lang) {
  const audioBuffer = Buffer.from(hex, 'hex');

  const form = new FormData();
  form.append('file', new Blob([audioBuffer]), 'audio.webm');
  form.append('model', 'whisper-large-v3-turbo');
  if (lang) form.append('language', lang);

  const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: form,
  });

  if (!res.ok) throw new Error(`STT error ${res.status}: ${await res.text()}`);

  const data = await res.json();
  return data.text;
}