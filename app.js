const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const AGENDA_DIR = './agenda';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/lab03', express.static(path.join(__dirname, 'pub')));

// GET /lab03 → sirve index.html
app.get('/lab03', (req, res) => {
  res.sendFile(path.join(__dirname, 'pub', 'index.html'));
});

// GET /api/eventos → lista todos los eventos
app.get('/api/eventos', (req, res) => {
  if (!fs.existsSync(AGENDA_DIR)) return res.json([]);
  const eventos = [];
  const fechas = fs.readdirSync(AGENDA_DIR);
  fechas.forEach(fecha => {
    const fechaPath = path.join(AGENDA_DIR, fecha);
    if (fs.statSync(fechaPath).isDirectory()) {
      const archivos = fs.readdirSync(fechaPath);
      archivos.forEach(archivo => {
        if (archivo.endsWith('.md')) {
          const contenido = fs.readFileSync(path.join(fechaPath, archivo), 'utf8');
          eventos.push({ fecha, hora: archivo.replace('.md', ''), descripcion: contenido });
        }
      });
    }
  });
  res.json(eventos);
});

// POST /api/eventos → crear evento
app.post('/api/eventos', (req, res) => {
  const { fecha, hora, descripcion } = req.body;
  if (!fecha || !hora || !descripcion)
    return res.status(400).json({ error: 'Campos requeridos' });

  const fechaFmt = fecha.replace(/-/g, '.'); // 2026-04-30 → 2026.04.30
  const horaFmt  = hora.replace(':', '.');   // 10:00 → 10.00
  const dir = path.join(AGENDA_DIR, fechaFmt);

  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${horaFmt}.md`), descripcion);
  res.json({ ok: true });
});

// PUT /api/eventos → editar evento
app.put('/api/eventos', (req, res) => {
  const { fecha, hora, descripcion } = req.body;
  const archivo = path.join(AGENDA_DIR, fecha, `${hora}.md`);
  if (!fs.existsSync(archivo))
    return res.status(404).json({ error: 'No encontrado' });
  fs.writeFileSync(archivo, descripcion);
  res.json({ ok: true });
});

// DELETE /api/eventos → eliminar evento
app.delete('/api/eventos', (req, res) => {
  const { fecha, hora } = req.body;
  const archivo = path.join(AGENDA_DIR, fecha, `${hora}.md`);
  if (!fs.existsSync(archivo))
    return res.status(404).json({ error: 'No encontrado' });
  fs.unlinkSync(archivo);
  // Eliminar carpeta si queda vacía
  const dir = path.join(AGENDA_DIR, fecha);
  if (fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
  res.json({ ok: true });
});

app.listen(8080, () => console.log('http://127.0.0.1:8080/lab03'));