const API_BASE = 'http://localhost:3000/api';
const API_URL = `${API_BASE}/incidentes`;

const formulario = document.getElementById('form-incidente');
const tituloFormulario = document.getElementById('titulo-formulario');
const campoId = document.getElementById('incidente-id');
const campoTipo = document.getElementById('tipo_incidente');
const campoDescripcion = document.getElementById('descripcion');
const campoLongitud = document.getElementById('longitud');
const campoLatitud = document.getElementById('latitud');
const campoPeligrosidad = document.getElementById('nivel_peligrosidad');
const campoEstado = document.getElementById('estado');
const campoUsuario = document.getElementById('usuario_reporta');
const botonGuardar = document.getElementById('btn-guardar');
const botonCancelar = document.getElementById('btn-cancelar');
const botonRefrescar = document.getElementById('btn-refrescar');
const tabla = document.getElementById('tabla-incidentes');

const statTotal = document.getElementById('stat-total');
const statAlto = document.getElementById('stat-alto');
const statTopTipo = document.getElementById('stat-top-tipo');

const badgeRol = document.getElementById('badge-rol');
const btnToggleAdmin = document.getElementById('btn-toggle-admin');

let incidentes = [];
let esAdmin = false;
let adminKey = '';

const actualizarInterfazRol = () => {
  if (esAdmin) {
    badgeRol.textContent = 'Rol: Administrador';
    badgeRol.className = 'badge bg-warning text-dark';
    btnToggleAdmin.textContent = 'Salir de Admin';
  } else {
    badgeRol.textContent = 'Rol: Ciudadano / Estudiante';
    badgeRol.className = 'badge bg-secondary';
    btnToggleAdmin.textContent = 'Modo Admin';
    limpiarFormulario();
  }
  mostrarIncidentes();
};

btnToggleAdmin.addEventListener('click', () => {
  if (esAdmin) {
    esAdmin = false;
    adminKey = '';
    actualizarInterfazRol();
    return;
  }

  const ingreso = prompt('Ingrese la clave de administrador:');
  if (!ingreso) return;
  adminKey = ingreso.trim();
  esAdmin = true;
  actualizarInterfazRol();
});

const map = L.map('mapa').setView([9.9328, -84.0832], 15);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap'
}).addTo(map);

const capaMarcadores = L.layerGroup().addTo(map);
const capaZonas = L.layerGroup().addTo(map);

map.on('click', (e) => {
  campoLatitud.value = e.latlng.lat.toFixed(6);
  campoLongitud.value = e.latlng.lng.toFixed(6);
});

const escapar = (texto) =>
  String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const colorPeligrosidad = (nivel) => {
  if (nivel === 'Alto') return 'bg-danger';
  if (nivel === 'Medio') return 'bg-warning text-dark';
  return 'bg-success';
};

const colorEstado = (estado) => {
  if (estado === 'Activo') return 'bg-primary';
  if (estado === 'En revision') return 'bg-secondary';
  return 'bg-success';
};

const limpiarFormulario = () => {
  formulario.reset();
  campoId.value = '';
  tituloFormulario.textContent = 'Registrar incidente';
  botonGuardar.textContent = 'Guardar incidente';
  botonCancelar.classList.add('d-none');
};

const prepararEdicion = (id) => {
  if (!esAdmin) {
    alert('Solo un usuario administrador puede editar incidentes.');
    return;
  }

  const incidente = incidentes.find((item) => item._id === id);
  if (!incidente) return;

  campoId.value = incidente._id;
  campoTipo.value = incidente.tipo_incidente;
  campoDescripcion.value = incidente.descripcion;
  campoLongitud.value = incidente.ubicacion.coordinates[0];
  campoLatitud.value = incidente.ubicacion.coordinates[1];
  campoPeligrosidad.value = incidente.nivel_peligrosidad;
  campoEstado.value = incidente.estado;
  campoUsuario.value = incidente.usuario_reporta;

  tituloFormulario.textContent = 'Editar incidente';
  botonGuardar.textContent = 'Actualizar incidente';
  botonCancelar.classList.remove('d-none');
  window.scrollTo(0, 0);
};

const confirmarIncidente = async (id) => {
  try {
    const respuesta = await fetch(`${API_URL}/${id}/votar`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tipo: 'confirmar',
        usuario: campoUsuario.value.trim() || 'Anonimo'
      })
    });
    if (!respuesta.ok) {
      alert('No se pudo registrar la confirmación.');
      return;
    }
    await Promise.all([cargarIncidentes(), cargarEstadisticas()]);
  } catch (error) {
    alert('No se pudo conectar con la API.');
  }
};

const eliminarIncidente = async (id) => {
  if (!esAdmin) {
    alert('Solo un usuario administrador puede eliminar incidentes.');
    return;
  }
  if (!confirm('¿Desea eliminar este incidente?')) return;

  try {
    const respuesta = await fetch(`${API_URL}/${id}`, {
      method: 'DELETE',
      headers: { 'x-admin-key': adminKey }
    });
    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      if (respuesta.status === 403) {
        esAdmin = false;
        adminKey = '';
        actualizarInterfazRol();
      }
      alert(resultado.mensaje || 'No se pudo eliminar el incidente.');
      return;
    }

    if (campoId.value === id) limpiarFormulario();
    await Promise.all([cargarIncidentes(), cargarEstadisticas()]);
  } catch (error) {
    alert('No se pudo conectar con la API. Verifique que el servidor esté corriendo.');
  }
};

const renderizarMapa = async () => {
  capaMarcadores.clearLayers();
  capaZonas.clearLayers();

  try {
    const resZonas = await fetch(`${API_BASE}/zonas-riesgo`);
    if (resZonas.ok) {
      const zonas = await resZonas.json();
      zonas.forEach((zona) => {
        const coords = zona.poligono?.coordinates?.[0];
        if (Array.isArray(coords)) {
          const latLngs = coords.map(([lng, lat]) => [lat, lng]);
          const color = zona.color_indicador === 'Rojo' ? '#dc3545' : '#ffc107';
          L.polygon(latLngs, { color, fillOpacity: 0.22 })
            .bindPopup(
              `<strong>${escapar(zona.nombre_zona)}</strong><br>` +
                `${escapar(zona.motivo_alerta || '')}`
            )
            .addTo(capaZonas);
        }
      });
    }
  } catch (_) {}

  incidentes.forEach((inc) => {
    const coords = inc.ubicacion?.coordinates;
    if (Array.isArray(coords) && coords.length === 2) {
      const [lng, lat] = coords;
      const color =
        inc.nivel_peligrosidad === 'Alto'
          ? '#dc3545'
          : inc.nivel_peligrosidad === 'Medio'
            ? '#fd7e14'
            : '#198754';

      L.circleMarker([lat, lng], {
        radius: 8,
        color,
        fillColor: color,
        fillOpacity: 0.85
      })
        .bindPopup(
          `<strong>${escapar(inc.tipo_incidente)}</strong><br>` +
            `${escapar(inc.descripcion)}<br>` +
            `<small>Confirmaciones: ${inc.confirmaciones || 0}</small>`
        )
        .addTo(capaMarcadores);
    }
  });
};

const mostrarIncidentes = () => {
  if (incidentes.length === 0) {
    tabla.innerHTML =
      '<tr><td colspan="5" class="text-center text-muted">No hay incidentes registrados</td></tr>';
    renderizarMapa();
    return;
  }

  tabla.innerHTML = incidentes
    .map((incidente) => {
      const botonesAdmin = esAdmin
        ? `
          <button type="button" class="btn btn-sm btn-warning btn-editar me-1" data-id="${incidente._id}">Editar</button>
          <button type="button" class="btn btn-sm btn-danger btn-eliminar" data-id="${incidente._id}">Eliminar</button>
        `
        : '';

      return `
      <tr>
        <td>${escapar(incidente.tipo_incidente)}</td>
        <td>${escapar(incidente.descripcion)}</td>
        <td><span class="badge ${colorPeligrosidad(incidente.nivel_peligrosidad)}">${escapar(incidente.nivel_peligrosidad)}</span></td>
        <td><span class="badge ${colorEstado(incidente.estado)}">${escapar(incidente.estado)}</span></td>
        <td class="text-end text-nowrap">
          <button type="button" class="btn btn-sm btn-outline-success btn-confirmar me-1" data-id="${incidente._id}" title="Confirmar incidente">
            Confirmar (${incidente.confirmaciones || 0})
          </button>
          ${botonesAdmin}
        </td>
      </tr>`;
    })
    .join('');

  document.querySelectorAll('.btn-confirmar').forEach((boton) => {
    boton.addEventListener('click', () => confirmarIncidente(boton.dataset.id));
  });

  if (esAdmin) {
    document.querySelectorAll('.btn-editar').forEach((boton) => {
      boton.addEventListener('click', () => prepararEdicion(boton.dataset.id));
    });

    document.querySelectorAll('.btn-eliminar').forEach((boton) => {
      boton.addEventListener('click', () => eliminarIncidente(boton.dataset.id));
    });
  }

  renderizarMapa();
};

const cargarEstadisticas = async () => {
  try {
    const res = await fetch(`${API_URL}/estadisticas`);
    if (!res.ok) return;
    const data = await res.json();

    statTotal.textContent = incidentes.length;

    const altoObj = (data.porPeligrosidad || []).find((x) => x._id === 'Alto');
    statAlto.textContent = altoObj ? altoObj.total : 0;

    if (data.porTipo && data.porTipo.length > 0) {
      statTopTipo.textContent = `${data.porTipo[0]._id} (${data.porTipo[0].total})`;
    } else {
      statTopTipo.textContent = 'Sin datos activos';
    }
  } catch (_) {}
};

const cargarIncidentes = async () => {
  try {
    const respuesta = await fetch(API_URL);
    if (!respuesta.ok) {
      alert('No se pudieron obtener los incidentes.');
      return;
    }
    incidentes = await respuesta.json();
    mostrarIncidentes();
    await cargarEstadisticas();
  } catch (error) {
    alert('No se pudo conectar con la API. Verifique que el servidor esté corriendo.');
  }
};

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const id = campoId.value;
  if (id && !esAdmin) {
    alert('Solo un usuario administrador puede actualizar incidentes.');
    return;
  }

  const datos = {
    tipo_incidente: campoTipo.value,
    descripcion: campoDescripcion.value,
    ubicacion: {
      type: 'Point',
      coordinates: [parseFloat(campoLongitud.value), parseFloat(campoLatitud.value)]
    },
    nivel_peligrosidad: campoPeligrosidad.value,
    estado: campoEstado.value,
    usuario_reporta: campoUsuario.value.trim() || 'Anonimo'
  };

  const url = id ? `${API_URL}/${id}` : API_URL;
  const metodo = id ? 'PUT' : 'POST';
  const headers = { 'Content-Type': 'application/json' };
  if (id) {
    headers['x-admin-key'] = adminKey;
  }

  try {
    const respuesta = await fetch(url, {
      method: metodo,
      headers,
      body: JSON.stringify(datos)
    });
    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      if (respuesta.status === 403) {
        esAdmin = false;
        adminKey = '';
        actualizarInterfazRol();
      }
      const detalle = resultado.errores ? resultado.errores.join('\n') : resultado.mensaje;
      alert('No se pudo guardar el incidente:\n' + detalle);
      return;
    }

    limpiarFormulario();
    await cargarIncidentes();
  } catch (error) {
    alert('No se pudo conectar con la API. Verifique que el servidor esté corriendo.');
  }
});

botonCancelar.addEventListener('click', limpiarFormulario);
botonRefrescar.addEventListener('click', cargarIncidentes);

cargarIncidentes();