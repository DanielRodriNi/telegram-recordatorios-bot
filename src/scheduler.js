const schedule = require('node-schedule');
const { removeReminder } = require('./store');
const { escapeHtml, formatCuando, TIPO_LABEL } = require('./format');
const { notificationKeyboard } = require('./keyboards');

// id -> node-schedule Job
const jobs = new Map();

const DAY_MS = 24 * 60 * 60 * 1000;

// node-schedule no soporta nativamente "cada X días". Para el tipo 'interval'
// se programa una regla que dispara cada día a la hora indicada y, en el
// callback, se compara la fecha actual contra la fecha de referencia
// (startDate) para decidir si toca enviar el aviso ese día.
function daysSince(date) {
  const start = new Date(date.year, date.month - 1, date.day);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today - start) / DAY_MS);
}

function shouldFire(reminder) {
  if (reminder.type !== 'interval') return true;
  const diff = daysSince(reminder.startDate);
  return diff >= 0 && diff % reminder.intervalDays === 0;
}

function buildRule(reminder) {
  if (reminder.type === 'once') {
    const { year, month, day } = reminder.date;
    return new Date(year, month - 1, day, reminder.hour, reminder.minute, 0);
  }

  const rule = new schedule.RecurrenceRule();
  rule.hour = reminder.hour;
  rule.minute = reminder.minute;
  rule.second = 0;

  // 'weekly' admite tanto el campo legacy `weekday` (un solo día) como el
  // nuevo `weekdays` (varios días a la vez); node-schedule acepta ambos.
  if (reminder.type === 'weekly') rule.dayOfWeek = reminder.weekdays || reminder.weekday;
  if (reminder.type === 'monthly') rule.date = reminder.dayOfMonth;
  // 'daily' e 'interval' no fijan dayOfWeek/date, así que disparan cada día.

  return rule;
}

// Esperas entre reintentos si falla el envío (fallos de red puntuales, Telegram caído...).
const RETRY_DELAYS_MS = [5, 15, 30, 60, 120, 300].map((s) => s * 1000);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isRetryable(err) {
  const code = err.response && err.response.error_code;
  // Sin código = error de red. 429 = demasiadas peticiones. 5xx = fallo de Telegram.
  return !code || code === 429 || code >= 500;
}

// Envía el aviso (con botones de posponer / hecho), reintentando si falla.
async function sendNotification(bot, chatId, message, subtitle, logId = '?') {
  const text = `⏰ <b>${escapeHtml(message)}</b>${subtitle ? `\n<i>${escapeHtml(subtitle)}</i>` : ''}`;
  const extra = { parse_mode: 'HTML', ...notificationKeyboard() };
  for (let attempt = 0; ; attempt++) {
    try {
      await bot.telegram.sendMessage(chatId, text, extra);
      if (attempt > 0) console.log(`Recordatorio ${logId} enviado tras ${attempt} reintento(s).`);
      return;
    } catch (err) {
      const canRetry = isRetryable(err) && attempt < RETRY_DELAYS_MS.length;
      console.error(
        `No se pudo enviar el recordatorio ${logId} (intento ${attempt + 1}):`,
        err.message,
        canRetry ? '— reintentando' : '— me rindo'
      );
      if (!canRetry) return;
      const retryAfter = err.parameters && err.parameters.retry_after;
      await sleep(retryAfter ? retryAfter * 1000 : RETRY_DELAYS_MS[attempt]);
    }
  }
}

function subtitleFor(reminder) {
  return `${TIPO_LABEL[reminder.type]} · ${formatCuando(reminder)}`;
}

function onceDate(reminder) {
  const { year, month, day } = reminder.date;
  return new Date(year, month - 1, day, reminder.hour, reminder.minute, 0);
}

function isPast(reminder) {
  return reminder.type === 'once' && onceDate(reminder) <= new Date();
}

// Fecha del próximo aviso (o null si no hay).
function nextFireDate(reminder) {
  if (reminder.type === 'once') return isPast(reminder) ? null : onceDate(reminder);
  if (reminder.type === 'interval') {
    const now = new Date();
    for (let i = 0; i <= reminder.intervalDays; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, reminder.hour, reminder.minute, 0);
      const start = new Date(reminder.startDate.year, reminder.startDate.month - 1, reminder.startDate.day);
      const diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - start) / DAY_MS);
      if (d > now && diff >= 0 && diff % reminder.intervalDays === 0) return d;
    }
    return null;
  }
  const job = jobs.get(reminder.id);
  const next = job && job.nextInvocation();
  return next ? new Date(next.getTime()) : null;
}

function scheduleReminder(bot, reminder) {
  const rule = buildRule(reminder);
  const job = schedule.scheduleJob(rule, async () => {
    if (!shouldFire(reminder)) return;
    await sendNotification(bot, reminder.chatId, reminder.message, subtitleFor(reminder), reminder.id);
    if (reminder.type === 'once') {
      removeReminder(reminder.chatId, reminder.id);
      cancelReminder(reminder.id);
    }
  });
  if (job) jobs.set(reminder.id, job);
  return job;
}

function cancelReminder(id) {
  const job = jobs.get(id);
  if (job) {
    job.cancel();
    jobs.delete(id);
  }
}

// Al arrancar: programa todo y envía (marcados como atrasados) los puntuales
// cuya hora pasó mientras el bot estaba apagado, para que no se pierdan.
function loadAllReminders(bot, reminders) {
  reminders.forEach((r) => {
    if (isPast(r)) {
      const era = `Atrasado · era para el ${formatCuando(r)}`;
      sendNotification(bot, r.chatId, r.message, era, r.id).then(() => removeReminder(r.chatId, r.id));
      return;
    }
    scheduleReminder(bot, r);
  });
}

// Posponer: reenvía el aviso pasados X minutos (en memoria; se pierde si el bot se reinicia).
function snooze(bot, chatId, message, minutes) {
  setTimeout(() => {
    sendNotification(bot, chatId, message, `Pospuesto ${minutes} min`).catch(() => {});
  }, minutes * 60 * 1000);
}

module.exports = { scheduleReminder, cancelReminder, loadAllReminders, nextFireDate, isPast, snooze };
