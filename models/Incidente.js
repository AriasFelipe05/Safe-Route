const mongoose = require('mongoose');


const votoSchema = new mongoose.Schema(
  {
    usuario: { type: String, trim: true, default: 'Anonimo' },
    tipo: { type: String, enum: ['confirmar', 'falso'], required: true },
    fecha: { type: Date, default: Date.now }
  },
  { _id: false }
);

const incidenteSchema = new mongoose.Schema(
  {
    tipo_incidente: {
      type: String,
      required: [true, 'El tipo de incidente es obligatorio'],
      enum: [
        'Robo / Asalto',
        'Iluminacion deficiente',
        'Acoso callejero',
        'Accidente vial',
        'Obra / Obstaculo vial',
        'Inundacion'
      ]
    },
    descripcion: {
      type: String,
      required: [true, 'La descripcion es obligatoria'],
      trim: true
    },
    ubicacion: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
        required: true
      },
      coordinates: {
        type: [Number], // Formato GeoJSON: [Longitud, Latitud]
        required: [true, 'Las coordenadas son obligatorias'],
        validate: {
          validator: (coords) =>
            Array.isArray(coords) &&
            coords.length === 2 &&
            coords.every((n) => typeof n === 'number' && !Number.isNaN(n)),
          message: 'Las coordenadas deben ser un arreglo de dos números [longitud, latitud]'
        }
      }
    },
    nivel_peligrosidad: {
      type: String,
      enum: ['Bajo', 'Medio', 'Alto'],
      default: 'Medio'
    },
    estado: {
      type: String,
      enum: ['Activo', 'En revision', 'Resuelto'],
      default: 'Activo'
    },
    usuario_reporta: {
      type: String,
      default: 'Anonimo',
      trim: true
    },
    
    detalles_adicionales: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    
    confirmaciones: {
      type: Number,
      default: 0,
      min: 0
    },
    votos: {
      type: [votoSchema],
      default: []
    }
  },
  {
    timestamps: { createdAt: 'fecha_creacion', updatedAt: 'fecha_actualizacion' },
    collection: 'incidents' 
  }
);

incidenteSchema.index({ ubicacion: '2dsphere' });

module.exports = mongoose.model('Incidente', incidenteSchema);