const express = require('express');
const mongoose = require('mongoose');
const Incidente = require('../models/Incidente');
const RiskZone = require('../models/RiskZone');

const router = express.Router();

const ADMIN_KEY = process.env.ADMIN_KEY || 'saferoute-admin-2026';

const exigirAdmin = (req, res, next) => {
  const clave = req.headers['x-admin-key'];
  if (!clave || clave !== ADMIN_KEY) {
    return res.status(403).json({
      ok: false,
      mensaje: 'Accion restringida a usuarios administradores'
    });
  }
  next();
};

const CAMPOS_PERMITIDOS = [
  'tipo_incidente',
  'descripcion',
  'ubicacion',
  'nivel_peligrosidad',
  'estado',
  'usuario_reporta',
  'detalles_adicionales'
];

const filtrarCampos = (body = {}) =>
  Object.fromEntries(Object.entries(body).filter(([k]) => CAMPOS_PERMITIDOS.includes(k)));

const manejarError = (res, error) => {
  if (error.name === 'ValidationError') {
    const detalles = Object.values(error.errors).map((e) => e.message);
    return res.status(400).json({ ok: false, mensaje: 'Datos invalidos', errores: detalles });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ ok: false, mensaje: `Valor invalido para "${error.path}"` });
  }
  console.error('Error en el servidor:', error);
  return res.status(500).json({ ok: false, mensaje: 'Error interno del servidor' });
};

const idValido = (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ ok: false, mensaje: 'El id proporcionado no es valido' });
    return false;
  }
  return true;
};

// GET incidentes cercanos usando índice 2dsphere ($near)
// Ej: GET /api/incidentes/cercanos?lng=-84.0832&lat=9.9328&distancia=500
router.get('/cercanos', async (req, res) => {
  try {
    const lng = parseFloat(req.query.lng);
    const lat = parseFloat(req.query.lat);
    const distancia = parseFloat(req.query.distancia) || 500;

    if (Number.isNaN(lng) || Number.isNaN(lat)) {
      return res.status(400).json({ ok: false, mensaje: 'Debe enviar lng y lat validos' });
    }

    const incidentes = await Incidente.find({
      ubicacion: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: distancia
        }
      }
    });

    res.status(200).json(incidentes);
  } catch (error) {
    manejarError(res, error);
  }
});

// GET verificar si un punto cae dentro de zonas de riesgo usando índice 2dsphere ($geoIntersects)
// Ej: GET /api/incidentes/evaluar-punto?lng=-84.0825&lat=9.9325
router.get('/evaluar-punto', async (req, res) => {
  try {
    const lng = parseFloat(req.query.lng);
    const lat = parseFloat(req.query.lat);

    if (Number.isNaN(lng) || Number.isNaN(lat)) {
      return res.status(400).json({ ok: false, mensaje: 'Debe enviar lng y lat validos' });
    }

    const zonas = await RiskZone.find({
      poligono: {
        $geoIntersects: {
          $geometry: { type: 'Point', coordinates: [lng, lat] }
        }
      }
    });

    res.status(200).json({
      enZonaRiesgo: zonas.length > 0,
      zonas
    });
  } catch (error) {
    manejarError(res, error);
  }
});

// GET estadísticas con Aggregation Pipeline
// Ej: GET /api/incidentes/estadisticas
router.get('/estadisticas', async (req, res) => {
  try {
    const porTipo = await Incidente.aggregate([
      { $match: { estado: { $ne: 'Resuelto' } } },
      {
        $group: {
          _id: '$tipo_incidente',
          total: { $sum: 1 },
          confirmacionesTotales: { $sum: '$confirmaciones' }
        }
      },
      { $sort: { total: -1 } }
    ]);

    const porPeligrosidad = await Incidente.aggregate([
      {
        $group: {
          _id: '$nivel_peligrosidad',
          total: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({ porTipo, porPeligrosidad });
  } catch (error) {
    manejarError(res, error);
  }
});

// PATCH votar / confirmar reporte (abierto a ciudadanos/estudiantes)
// Ej: PATCH /api/incidentes/:id/votar
router.patch('/:id/votar', async (req, res) => {
  if (!idValido(req, res)) return;
  try {
    const { tipo = 'confirmar', usuario = 'Anonimo' } = req.body;
    if (!['confirmar', 'falso'].includes(tipo)) {
      return res.status(400).json({ ok: false, mensaje: 'Tipo de voto invalido' });
    }

    const update = {
      $push: { votos: { usuario, tipo, fecha: new Date() } }
    };
    if (tipo === 'confirmar') {
      update.$inc = { confirmaciones: 1 };
    }

    const actualizado = await Incidente.findByIdAndUpdate(req.params.id, update, {
      returnDocument: 'after',
      runValidators: true
    });

    if (!actualizado) {
      return res.status(404).json({ ok: false, mensaje: 'Incidente no encontrado' });
    }

    res.status(200).json(actualizado);
  } catch (error) {
    manejarError(res, error);
  }
});

// GET listar (mas recientes primero)
router.get('/', async (req, res) => {
  try {
    const incidentes = await Incidente.find().sort({ fecha_creacion: -1 });
    res.status(200).json(incidentes);
  } catch (error) {
    manejarError(res, error);
  }
});

// POST agregar (abierto a ciudadanos/estudiantes)
router.post('/', async (req, res) => {
  try {
    const nuevo = await Incidente.create(filtrarCampos(req.body));
    res.status(201).json(nuevo);
  } catch (error) {
    manejarError(res, error);
  }
});

// PUT actualizar (restringido a Administrador)
router.put('/:id', exigirAdmin, async (req, res) => {
  if (!idValido(req, res)) return;
  try {
    const actualizado = await Incidente.findByIdAndUpdate(
      req.params.id,
      filtrarCampos(req.body),
      { returnDocument: 'after', runValidators: true }
    );
    if (!actualizado) {
      return res.status(404).json({ ok: false, mensaje: 'Incidente no encontrado' });
    }
    res.status(200).json(actualizado);
  } catch (error) {
    manejarError(res, error);
  }
});

// DELETE eliminar (restringido a Administrador)
router.delete('/:id', exigirAdmin, async (req, res) => {
  if (!idValido(req, res)) return;
  try {
    const eliminado = await Incidente.findByIdAndDelete(req.params.id);
    if (!eliminado) {
      return res.status(404).json({ ok: false, mensaje: 'Incidente no encontrado' });
    }
    res.status(200).json({ ok: true, mensaje: 'Incidente eliminado correctamente', eliminado });
  } catch (error) {
    manejarError(res, error);
  }
});

module.exports = router;