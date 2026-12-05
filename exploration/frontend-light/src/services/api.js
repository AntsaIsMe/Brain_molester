async function parseErrorMessage(response, fallback) {
  try {
    const payload = await response.json();
    return payload?.detail || payload?.error || payload?.message || fallback;
  } catch {
    return fallback;
  }
}

async function blobToHex(blob) {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Checks whether the Node backend is reachable.
 */
export async function checkHealth() {
  const response = await fetch('/health');
  if (!response.ok) return false;
  const data = await response.json();
  return data?.status === 'ok';
}

/**
 * Sends a captured webcam frame to the YOLO endpoint and returns predictions.
 */
export async function detectObjects(imageBlob) {
  const formData = new FormData();
  formData.append('file', imageBlob, 'frame.jpg');

  const response = await fetch('/api/yolo/detect', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Detection failed (${response.status})`));
  }

  const data = await response.json();
  return Array.isArray(data.predictions) ? data.predictions : [];
}

/**
 * Requests a natural-language scene description for an image frame in the active language.
 */
export async function describeScene(imageBlob, language = 'fr') {
  const formData = new FormData();
  formData.append('file', imageBlob, 'scene.jpg');
  formData.append('language', language);

  const response = await fetch('/api/imgdescri', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Description failed (${response.status})`));
  }

  return response.json();
}

/**
 * Sends recorded audio as hex to the STT endpoint and returns the transcription text.
 */
export async function transcribeAudio(audioBlob, lang) {
  const audioHex = await blobToHex(audioBlob);
  if (!audioHex) {
    throw new Error('Recorded audio is empty.');
  }

  const response = await fetch('/api/stt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioHex, lang }),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Transcription failed (${response.status})`));
  }

  const data = await response.json();
  return typeof data?.text === 'string' ? data.text.trim() : '';
}
