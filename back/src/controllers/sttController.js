
import { hexToText } from '../services/sttServices.js';

export const speechToText = async (req, res) => {
  const { audioHex, lang } = req.body;

  if (!audioHex || !/^[0-9a-fA-F]+$/.test(audioHex)) {
    return res.status(400).json({ error: 'audioHex must be a hexadecimal string' });
  }

  try {
    const text = await hexToText(audioHex, lang);
    res.json({ text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'STT failed' });
  }
};