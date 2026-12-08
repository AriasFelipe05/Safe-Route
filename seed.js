require('dotenv').config();
const mongoose = require('mongoose');

const poblarBaseDeDatos = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const db = mongoose.connection.db;
    console.log('Conectado a SafeRouteDB. Creando colecciones e insertando datos iniciales...');

    const colecciones = [
      'users',
      'roles',
      'incidents',
      'incident_categories',
      'safe_routes',
      'risk_zones',
      'notifications',
      'user_emergency_contacts',
      'infrastructure_reports',
      'municipalities',
      'feedback_reviews',
      'audit_logs',
      'system_configurations'
    ];

    const existentes = (await db.listCollections().toArray()).map((c) => c.name);
    for (const nombre of colecciones) {
      if (existentes.includes(nombre)) {
        await db.collection(nombre).drop();
      }
      await db.createCollection(nombre);
    }

    // 1. roles
    const rolResult = await db.collection('roles').insertMany([
      {
        nombre_rol: 'Ciudadano_Estudiante',
        permisos: ['crear_reporte', 'consultar_rutas', 'recibir_alertas'],
        descripcion: 'Usuario regular de la plataforma con permisos de geolocalizacion y reportes comunitarios.'
      },
      {
        nombre_rol: 'Administrador',
        permisos: ['validar_reportes', 'gestionar_zonas', 'ver_auditoria'],
        descripcion: 'Personal encargado de moderar incidentes y gestionar zonas de riesgo.'
      }
    ]);

    // 2. users
    await db.collection('users').insertMany([
      {
        nombre: 'Jordan Chaves',
        correo: 'jchaves20617@ufide.ac.cr',
        rol_id: rolResult.insertedIds[0],
        universidad: 'Universidad Fidelitas',
        estado: 'Activo',
        fecha_registro: new Date()
      },
      {
        nombre: 'Isaac Arias',
        correo: 'iarias90770@ufide.ac.cr',
        rol_id: rolResult.insertedIds[1],
        universidad: 'Universidad Fidelitas',
        estado: 'Activo',
        fecha_registro: new Date()
      }
    ]);

    // 3. incident_categories
    await db.collection('incident_categories').insertMany([
      { nombre: 'Robo / Asalto', gravedad_base: 5, icono: 'shield-alert' },
      { nombre: 'Iluminacion deficiente', gravedad_base: 3, icono: 'lightbulb-off' },
      { nombre: 'Acoso callejero', gravedad_base: 4, icono: 'alert-triangle' },
      { nombre: 'Obra / Obstaculo vial', gravedad_base: 2, icono: 'construction' }
    ]);

    // 4. incidents
    const incidentResult = await db.collection('incidents').insertMany([
      {
        tipo_incidente: 'Robo / Asalto',
        descripcion: 'Sujeto en motocicleta interceptando transeúntes cerca del campus universitario.',
        ubicacion: { type: 'Point', coordinates: [-84.0832, 9.9328] },
        nivel_peligrosidad: 'Alto',
        estado: 'Activo',
        usuario_reporta: 'jchaves20617@ufide.ac.cr',
        fecha_creacion: new Date()
      },
      {
        tipo_incidente: 'Iluminacion deficiente',
        descripcion: 'Tres luminarias apagadas en el tramo peatonal hacia la parada de autobuses.',
        ubicacion: { type: 'Point', coordinates: [-84.0815, 9.9341] },
        nivel_peligrosidad: 'Medio',
        estado: 'Activo',
        usuario_reporta: 'ghernandez50671@ufide.ac.cr',
        fecha_creacion: new Date()
      }
    ]);

    // 5. risk_zones
    await db.collection('risk_zones').insertOne({
      nombre_zona: 'Sector Periferico Sur - Zona Roja',
      nivel_alerta: 'Alto',
      color_indicador: 'Rojo',
      poligono: {
        type: 'Polygon',
        coordinates: [
          [
            [-84.0850, 9.9300],
            [-84.0800, 9.9300],
            [-84.0800, 9.9350],
            [-84.0850, 9.9350],
            [-84.0850, 9.9300]
          ]
        ]
      },
      motivo_alerta: 'Alta concentracion de reportes de asaltos y luminarias danadas en horario nocturno.'
    });

    // Crear indices 2dsphere
    await db.collection('incidents').createIndex({ ubicacion: '2dsphere' });
    await db.collection('risk_zones').createIndex({ poligono: '2dsphere' });

    console.log(' Las colecciones e indices 2dsphere fueron creados y poblados con exito');
    process.exit(0);
  } catch (error) {
    console.error('Error poblando la base de datos:', error);
    process.exit(1);
  }
};

poblarBaseDeDatos();