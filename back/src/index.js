import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import morgan from 'morgan';
import fs from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import dns from 'dns';

dns.setDefaultResultOrder('ipv4first');

// Chargement des variables d'environnement
dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

// Compatibility aliases for frontend-light paths alongside /api/* conventions
const ROUTE_ALIASES = {
  yolo: '/yolo',
  imgdescri: '/describe',
};

// --- Middlewares de Sécurité et Utilitaires ---
app.use(cors());
app.use(morgan('dev')); // Affiche les logs des requêtes dans le terminal
app.use(express.json()); // Permet de lire le format JSON dans req.body

// --- Routes de Test & Santé ---
app.get('/', (req, res) => {
  res.json({ message: 'Votre backend Node.js + MySQL est sécurisé et opérationnel !' });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/test', (_req, res) => {
  res.send('brain fucking');
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const routesDir = path.join(__dirname, 'routes');

if (fs.existsSync(routesDir)) {
  for (const file of fs.readdirSync(routesDir)) {
    if (!file.endsWith('Routes.js')) continue;
    const route = await import(`./routes/${file}`);
    const routeName = file.replace('Routes.js', '').toLocaleLowerCase();

    app.use(`/api/${routeName}`, route.default);
    if (ROUTE_ALIASES[routeName]) {
      app.use(ROUTE_ALIASES[routeName], route.default);
    }
  }
}

// Démarrage du serveur
app.listen(PORT, HOST, () => {
  console.log(`Serveur démarré sur http://${HOST}:${PORT}`);
});
