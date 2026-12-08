const mongoose = require('mongoose');

const riskZoneSchema = new mongoose.Schema(
  {
    nombre_zona: { type: String, required: true, trim: true },
    nivel_alerta: { type: String, enum: ['Bajo', 'Medio', 'Alto'], default: 'Alto' },
    color_indicador: { type: String, enum: ['Verde', 'Amarillo', 'Rojo'], default: 'Rojo' },
    poligono: {
      type: {
        type: String,
        enum: ['Polygon'],
        required: true
      },
      coordinates: {
        type: [[[Number]]], 
        required: true
      }
    },
    motivo_alerta: { type: String, trim: true }
  },
  {
    timestamps: true,
    collection: 'risk_zones'
  }
);

riskZoneSchema.index({ poligono: '2dsphere' });

module.exports = mongoose.model('RiskZone', riskZoneSchema);