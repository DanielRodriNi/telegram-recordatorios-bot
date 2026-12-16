const DIA_NOMBRE = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DIA_ABREV = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MES_ABREV = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const TIPO_LABEL = {
  daily: 'Diario',
  weekly: 'Semanal',
  interval: 'Cada X días',
  monthly: 'Mensual',
  once: 'Puntual',
};

const TIPO_ICONO = {
  daily: '☀️',
  weekly: '📅',
  interval: '🔁',
  monthly: '🗓️',
  once: '📌',
};

function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatHora(r) {
  return `${String(r.hour).padStart(2, '0')}:${String(r.minute).padStart(2, '0')}`;
}

function formatFecha(date) {
  return `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
}

function formatCuando(r) {
  const hora = formatHora(r);
  if (r.type === 'weekly') {
    const dias = r.weekdays || (r.weekday !== undefined ? [r.weekday] : []);
    return `${dias.map((d) => DIA_NOMBRE[d]).join(', ')} ${hora}`;
  }
  if (r.type === 'interval') return `cada ${r.intervalDays} días (desde ${formatFecha(r.startDate)}) ${hora}`;
  if (r.type === 'monthly') return `día ${r.dayOfMonth} de cada mes ${hora}`;
  if (r.type === 'once') return `${formatFecha(r.date)} ${hora}`;
  return hora; // daily
}

// "hoy 18:00", "mañana 18:00" o "lun 21 dic 18:00"
function formatProximo(date) {
  if (!date) return null;
  const hora = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  const hoy = new Date();
  const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const inicioFecha = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dias = Math.round((inicioFecha - inicioHoy) / (24 * 60 * 60 * 1000));
  if (dias === 0) return `hoy ${hora}`;
  if (dias === 1) return `mañana ${hora}`;
  const anio = date.getFullYear() !== hoy.getFullYear() ? ` ${date.getFullYear()}` : '';
  return `${DIA_ABREV[date.getDay()]} ${date.getDate()} ${MES_ABREV[date.getMonth()]}${anio} ${hora}`;
}

// Línea de texto plano (confirmaciones de los comandos de texto).
function formatReminderLine(r) {
  return `#${r.id} [${TIPO_LABEL[r.type]}] ${formatCuando(r)} — ${r.message}`;
}

// Tarjeta en HTML para la lista de /recordatorios.
function formatReminderCard(r, proximo) {
  const lineas = [
    `${TIPO_ICONO[r.type]} <b>${escapeHtml(r.message)}</b>`,
    `     <i>${TIPO_LABEL[r.type]} · ${escapeHtml(formatCuando(r))}</i>`,
  ];
  const prox = formatProximo(proximo);
  if (prox) lineas.push(`     ⏭️ Próximo: ${prox}  <code>#${r.id}</code>`);
  else lineas.push(`     <code>#${r.id}</code>`);
  return lineas.join('\n');
}

module.exports = {
  DIA_NOMBRE,
  TIPO_LABEL,
  TIPO_ICONO,
  escapeHtml,
  formatHora,
  formatFecha,
  formatCuando,
  formatProximo,
  formatReminderLine,
  formatReminderCard,
};
