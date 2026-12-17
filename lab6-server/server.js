// Лабораторна робота № 6. Варіант 8: фреймворк Koa, додаткове поле topic
const path = require('node:path');
const { mkdir, appendFile } = require('node:fs/promises');
const { randomUUID } = require('node:crypto');

const Koa = require('koa');
const Router = require('@koa/router');
const serve = require('koa-static');
const bodyParser = require('koa-bodyparser');

// Налаштування сервера
const HOST = '0.0.0.0';
const PORT = 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');          // статичні файли
const DATA_DIR = path.join(__dirname, 'data');              // поза public/
const FEEDBACK_FILE = path.join(DATA_DIR, 'feedback.jsonl');

// Обмеження довжини полів
const LIMITS = { name: 100, email: 254, subject: 150, message: 2000 };

// Варіант 8: дозволені значення topic (ті самі, що в <select>)
const ALLOWED_TOPICS = ['cooperation', 'question', 'feedback'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const app = new Koa();
const router = new Router();

// 1. Обробка помилок: браузер отримує лише загальний JSON без шляхів і стеку
app.use(async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    if (err.status === 400 || err.status === 413 || err.status === 415) {
      // помилки від bodyParser: некоректний JSON, завелике тіло, не JSON
      ctx.status = err.status;
      ctx.body = { ok: false, error: 'Invalid request body. Send a JSON object up to 10 KB.' };
    } else if (err.status >= 401 && err.status < 500) {
      // інші помилки клієнта (наприклад, 403 при спробі вийти за межі public/)
      ctx.status = err.status;
      ctx.body = { ok: false, error: 'Request rejected.' };
    } else {
      console.error('[server error]', err);
      ctx.status = 500;
      ctx.body = { ok: false, error: 'Internal server error.' };
    }
  }
});

// 2. Читання JSON із тіла запиту, ліміт ~10 КБ
app.use(bodyParser({
  enableTypes: ['json'],
  jsonLimit: '10kb',
  strict: true
}));

// 3. Валідація даних форми
function validate(body) {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return 'Request body must be a JSON object.';
  }

  const { name, email, subject, message, topic } = body;

  for (const [field, value] of Object.entries({ name, email, subject, message })) {
    if (typeof value !== 'string') {
      return `Field "${field}" must be a string.`;
    }
    if (value.trim() === '') {
      return `Field "${field}" is required.`;
    }
    if (value.trim().length > LIMITS[field]) {
      return `Field "${field}" must be at most ${LIMITS[field]} characters.`;
    }
  }

  if (!EMAIL_RE.test(email.trim())) {
    return 'A valid email address is required.';
  }

  // Варіант 8: обов'язкове поле topic, лише три значення з <select>
  if (typeof topic !== 'string' || !ALLOWED_TOPICS.includes(topic)) {
    return 'Field "topic" is required and must be one of: ' + ALLOWED_TOPICS.join(', ') + '.';
  }

  return null;
}

// 4. Маршрут POST /api/contact
router.post('/api/contact', async (ctx) => {
  // якщо тіло порожнє або не JSON, bodyParser залишає {}; перевіряємо сирий тип
  const body = ctx.request.rawBody ? ctx.request.body : undefined;

  const error = validate(body);
  if (error) {
    ctx.status = 400;
    ctx.body = { ok: false, error };
    return;
  }

  // id і createdAt створює сервер, а не браузер
  const record = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    name: body.name.trim(),
    email: body.email.trim(),
    subject: body.subject.trim(),
    message: body.message.trim(),
    topic: body.topic
  };

  try {
    await mkdir(DATA_DIR, { recursive: true });
    await appendFile(FEEDBACK_FILE, JSON.stringify(record) + '\n', 'utf8');
  } catch (err) {
    console.error('[file write error]', err);
    ctx.status = 500;
    ctx.body = { ok: false, error: 'Could not save feedback. Please try again later.' };
    return;
  }

  ctx.status = 201;
  ctx.body = { ok: true, message: 'Feedback saved locally.', id: record.id };
});

app.use(router.routes());
app.use(router.allowedMethods());

// 5. Роздача статичного сайту з public/ засобами фреймворку
app.use(serve(PUBLIC_DIR));

app.listen(PORT, HOST, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`In local network: http://<IP-адреса комп'ютера>:${PORT}`);
});
