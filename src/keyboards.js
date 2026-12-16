const { Markup } = require('telegraf');

const DIA_CORTO = ['D', 'L', 'M', 'X', 'J', 'V', 'S']; // domingo..sábado

function freqKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback('☀️ Cada día', 'f:daily')],
    [Markup.button.callback('🔁 Cada X días', 'f:interval')],
    [Markup.button.callback('📅 Días concretos', 'f:weekdays')],
    [Markup.button.callback('🗓️ Mensual', 'f:monthly')],
    [Markup.button.callback('📌 Una vez', 'f:once')],
    [Markup.button.callback('✖️ Cancelar', 'f:cancel')],
  ]);
}

function weekdayKeyboard(selected) {
  const row = DIA_CORTO.map((label, i) =>
    Markup.button.callback(selected.includes(i) ? `✅${label}` : label, `wd:${i}`)
  );
  return Markup.inlineKeyboard([row, [Markup.button.callback('Continuar ▶️', 'wd:ok')]]);
}

function domKeyboard() {
  const rows = [];
  for (let i = 1; i <= 28; i += 7) {
    rows.push(
      Array.from({ length: 7 }, (_, j) => i + j).map((d) =>
        Markup.button.callback(String(d), `dom:${d}`)
      )
    );
  }
  return Markup.inlineKeyboard(rows);
}

function hourKeyboard() {
  const rows = [];
  for (let i = 0; i < 24; i += 6) {
    rows.push(
      Array.from({ length: 6 }, (_, j) => i + j).map((h) =>
        Markup.button.callback(String(h).padStart(2, '0'), `h:${h}`)
      )
    );
  }
  return Markup.inlineKeyboard(rows);
}

function minuteKeyboard() {
  return Markup.inlineKeyboard([
    [0, 15, 30, 45].map((m) => Markup.button.callback(`:${String(m).padStart(2, '0')}`, `mi:${m}`)),
    [Markup.button.callback('✏️ Escribir otra hora (HH:MM)', 'mi:manual')],
  ]);
}

function confirmKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback('✅ Confirmar', 'c:yes'), Markup.button.callback('✖️ Cancelar', 'c:no')],
  ]);
}

function mainMenuKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback('➕ Nuevo recordatorio', 'menu:new')],
    [Markup.button.callback('📋 Mis recordatorios', 'menu:list')],
  ]);
}

// Botones bajo cada aviso: posponer o marcar como hecho.
function notificationKeyboard() {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback('💤 10 min', 'sn:10'),
      Markup.button.callback('💤 1 h', 'sn:60'),
      Markup.button.callback('✅ Hecho', 'done'),
    ],
  ]);
}

function truncar(str, max) {
  return str.length > max ? `${str.slice(0, max - 1)}…` : str;
}

function listKeyboard(reminders) {
  const rows = reminders.map((r) => [
    Markup.button.callback(`🗑️ #${r.id} ${truncar(r.message, 28)}`, `del:${r.id}`),
  ]);
  rows.push([Markup.button.callback('➕ Nuevo recordatorio', 'menu:new')]);
  return Markup.inlineKeyboard(rows);
}

function deleteConfirmKeyboard(id) {
  return Markup.inlineKeyboard([
    [Markup.button.callback('🗑️ Sí, borrar', `delok:${id}`), Markup.button.callback('↩️ No', 'menu:list')],
  ]);
}

module.exports = {
  DIA_CORTO,
  mainMenuKeyboard,
  notificationKeyboard,
  listKeyboard,
  deleteConfirmKeyboard,
  freqKeyboard,
  weekdayKeyboard,
  domKeyboard,
  hourKeyboard,
  minuteKeyboard,
  confirmKeyboard,
};
