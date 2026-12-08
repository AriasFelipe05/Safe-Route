require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const conectarDB = require('./config/db');
const incidenteRoutes = require('./routes/incidenteRoutes');
const RiskZone = require('./models/RiskZone');

const app = express();
const PORT = process.env.PORT || 3000;


app.use(cors());
app.use(express.json());


app.use(express.static(path.join(__dirname, 'frontend')));


app.get('/api/zonas-riesgo', async (req, res) => {
  try {
    const zonas = await RiskZone.find();
    res.status(200).json(zonas);
  } catch (error) {
    console.error('Error al obtener zonas de riesgo:', error);
    res.status(500).json({ ok: false, mensaje: 'Error interno del servidor' });
  }
});


app.use('/api/incidentes', incidenteRoutes);


app.use((req, res) => {
  res.status(404).json({ ok: false, mensaje: 'Ruta no encontrada' });
});


app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, mensaje: 'JSON mal formado' });
  }
  console.error(err);
  res.status(500).json({ ok: false, mensaje: 'Error interno del servidor' });
});


conectarDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
  });
});

module.exports = app;