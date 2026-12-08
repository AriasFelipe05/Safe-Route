# Safe-Route
=======
# SafeRoute — Plataforma Inteligente de Rutas Seguras (API + Web)

Proyecto académico de base de datos NoSQL (**MongoDB**), **Node.js**, **Express**, **Mongoose** y **Leaflet** orientado al reporte comunitario de incidentes urbanos, visualización de zonas de riesgo y consulta geoespacial.

## Estructura del proyecto

- `config/db.js`: Conexión a MongoDB mediante Mongoose.
- `models/Incidente.js`: Esquema de incidentes con índice geoespacial `2dsphere`, subdocumentos embebidos (`votos`, `confirmaciones`) y `detalles_adicionales`.
- `models/RiskZone.js`: Esquema de zonas de riesgo con geometría GeoJSON (`Polygon`) e índice `2dsphere`.
- `routes/incidenteRoutes.js`: Endpoints CRUD, consultas geoespaciales, estadísticas con Aggregation Pipeline, votación comunitaria y control de rol administrador.
- `server.js`: Configuración del servidor Express, CORS, archivos estáticos de `frontend/` y endpoint de zonas de riesgo.
- `seed.js`: Script de inicialización y carga de datos de prueba en `SafeRouteDB`.
- `frontend/index.html` y `frontend/app.js`: Interfaz web con mapa interactivo (Leaflet), tarjetas de estadísticas y gestión de roles.

## Requisitos previos

- **Node.js** (v18 o superior recomendado)
- **MongoDB** corriendo en local (`mongodb://127.0.0.1:27017`) o cluster en MongoDB Atlas

## Configuración y ejecución

1. **Instalar dependencias:**
   ```bash
   npm install

Configurar variables de entorno (.env):
Crea un archivo .env en la raíz del proyecto:

PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/SafeRouteDB
ADMIN_KEY=saferoute-admin-2026

node seed.js

node server.js

Ciudadano / Estudiante (por defecto): Puede registrar nuevos incidentes (POST) y confirmar reportes existentes (PATCH /:id/votar). Los botones Editar y Eliminar permanecen ocultos/bloqueados.

Administrador: En la barra superior, pulsa Modo Admin e ingresa la clave configurada en ADMIN_KEY (por defecto: saferoute-admin-2026). Las rutas PUT y DELETE validan la cabecera x-admin-key en el backend.

URLs y endpoints para revisar y probar datos

Interfaz web: http://localhost:3000 (o vía Live Server en http://127.0.0.1:5501/frontend/index.html)

Listar todos los incidentes (GET): http://localhost:3000/api/incidentes

Crear incidente (POST): http://localhost:3000/api/incidentes

Confirmar / votar incidente (PATCH): http://localhost:3000/api/incidentes/:id/votar

Incidentes cercanos con $near (GET): http://localhost:3000/api/incidentes/cercanos?lng=-84.0832&lat=9.9328&distancia=500

Evaluar punto dentro de zona de riesgo con $geoIntersects (GET): http://localhost:3000/api/incidentes/evaluar-punto?lng=-84.0825&lat=9.9325

Estadísticas con Aggregation Pipeline (GET): http://localhost:3000/api/incidentes/estadisticas

Zonas de riesgo (GET): http://localhost:3000/api/zonas-riesgo

Editar / Eliminar incidente (PUT / DELETE con header x-admin-key: saferoute-admin-2026): http://localhost:3000/api/incidentes/:id


>>>>>>> 7297973 (Entrega final SafeRoute - Base de datos NoSQL)
