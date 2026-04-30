let vistaActual = 'lista';
let editando = null;   // { fecha, hora } del evento en edición

async function cargarEventos() {
  const res = await fetch('/api/eventos');
  const eventos = await res.json();
  renderizar(eventos);
}

function renderizar(eventos) {
  const div = document.getElementById('lista-eventos');
  const stats = document.getElementById('estadisticas');

  if (vistaActual === 'estructura') {
    renderEstructura(eventos, div);
  } else {
    renderLista(eventos, div);
  }

  const fechasUnicas = new Set(eventos.map(e => e.fecha)).size;
  stats.innerHTML = `
    <h3>📊 Estadísticas</h3>
    <p>Total Eventos: <strong>${eventos.length}</strong> &nbsp;|&nbsp;
       Fechas Únicas: <strong>${fechasUnicas}</strong></p>`;
}

function renderLista(eventos, div) {
  if (!eventos.length) { div.innerHTML = '<p>Sin eventos.</p>'; return; }
  // Agrupar por fecha
  const grupos = {};
  eventos.forEach(e => {
    if (!grupos[e.fecha]) grupos[e.fecha] = [];
    grupos[e.fecha].push(e);
  });
  div.innerHTML = Object.keys(grupos).sort().map(fecha => `
    <div class="grupo-fecha">
      <h3>📆 ${fecha}</h3>
      ${grupos[fecha].sort((a,b)=>a.hora.localeCompare(b.hora)).map(e => `
        <div class="evento-card">
          <div>
            <span class="hora">⏱ ${e.hora.replace('.', ':')}</span>
            <p>${e.descripcion}</p>
          </div>
          <div class="acciones">
            <button class="btn-edit" onclick="iniciarEdicion('${e.fecha}','${e.hora}')">Editar</button>
            <button class="btn-del"  onclick="eliminarEvento('${e.fecha}','${e.hora}')">Eliminar</button>
          </div>
        </div>`).join('')}
    </div>`).join('');
}

function renderEstructura(eventos, div) {
  const grupos = {};
  eventos.forEach(e => {
    if (!grupos[e.fecha]) grupos[e.fecha] = [];
    grupos[e.fecha].push(e.hora + '.md');
  });
  div.innerHTML = '<pre>agenda/\n' +
    Object.keys(grupos).sort().map(f =>
      `├── ${f}/\n${grupos[f].sort().map(h => `│   └── ${h}`).join('\n')}`
    ).join('\n') + '</pre>';
}

async function guardarEvento() {
  const fecha = document.getElementById('inp-fecha').value;
  const hora  = document.getElementById('inp-hora').value;
  const desc  = document.getElementById('inp-desc').value.trim();

  if (!fecha || !hora || !desc) { alert('Completa todos los campos'); return; }

  if (editando) {
    // Primero eliminar el viejo si cambió fecha/hora
    const fechaFmt = editando.fecha;
    const horaFmt  = editando.hora;
    const nuevaFecha = fecha.replace(/-/g, '.');
    const nuevaHora  = hora.replace(':', '.');
    if (fechaFmt !== nuevaFecha || horaFmt !== nuevaHora) {
      await fetch('/api/eventos', { method: 'DELETE',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ fecha: fechaFmt, hora: horaFmt }) });
      await fetch('/api/eventos', { method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ fecha, hora, descripcion: desc }) });
    } else {
      await fetch('/api/eventos', { method: 'PUT',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ fecha: fechaFmt, hora: horaFmt, descripcion: desc }) });
    }
    cancelarEdicion();
  } else {
    await fetch('/api/eventos', { method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ fecha, hora, descripcion: desc }) });
    document.getElementById('inp-fecha').value = '';
    document.getElementById('inp-hora').value  = '';
    document.getElementById('inp-desc').value  = '';
  }
  cargarEventos();
}

function iniciarEdicion(fecha, hora) {
  editando = { fecha, hora };
  fetch('/api/eventos').then(r => r.json()).then(eventos => {
    const ev = eventos.find(e => e.fecha === fecha && e.hora === hora);
    const [y,m,d] = fecha.split('.');
    document.getElementById('inp-fecha').value = `${y}-${m}-${d}`;
    document.getElementById('inp-hora').value  = hora.replace('.', ':');
    document.getElementById('inp-desc').value  = ev.descripcion;
    document.getElementById('form-titulo').textContent = '✏️ Editar Evento';
    document.getElementById('btn-guardar').textContent = 'Actualizar';
    document.getElementById('btn-cancelar').style.display = 'inline';
  });
}

function cancelarEdicion() {
  editando = null;
  document.getElementById('inp-fecha').value = '';
  document.getElementById('inp-hora').value  = '';
  document.getElementById('inp-desc').value  = '';
  document.getElementById('form-titulo').textContent = '✏️ Nuevo Evento';
  document.getElementById('btn-guardar').textContent = 'Guardar';
  document.getElementById('btn-cancelar').style.display = 'none';
}

async function eliminarEvento(fecha, hora) {
  if (!confirm('¿Eliminar evento?')) return;
  await fetch('/api/eventos', { method: 'DELETE',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ fecha, hora }) });
  cargarEventos();
}

function setVista(v) { vistaActual = v; cargarEventos(); }

// Cargar al iniciar
cargarEventos();