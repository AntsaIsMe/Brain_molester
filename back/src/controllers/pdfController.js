import {extractWithImageMarkers} from '../services/pdfServices.js'

export const analyse = async (req, res) => {
  try {
    const text = await extractWithImageMarkers(req.body.text)
    res.status(201).json({ 
        text : 
      });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};