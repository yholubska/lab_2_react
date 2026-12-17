// 1. localStorage: інформація про ОС і браузер
const info = {
  userAgent: navigator.userAgent,
  platform: navigator.platform,
  language: navigator.language,
  vendor: navigator.vendor,
  cookieEnabled: navigator.cookieEnabled,
  screenSize: screen.width + 'x' + screen.height,
  online: navigator.onLine
};
for (const key in info) {
  localStorage.setItem(key, info[key]);
}

// показ у футері всього, що є в localStorage
const footer = document.getElementById('site-footer');
footer.innerHTML = '';
for (let i = 0; i < localStorage.length; i++) {
  const key = localStorage.key(i);
  footer.innerHTML += `<p><b>${key}:</b> ${localStorage.getItem(key)}</p>`;
}

// 2. Коментарі з сервера (варіант 8)
async function loadComments() {
  try {
    const response = await fetch('https://jsonplaceholder.typicode.com/posts/8/comments');
    const data = await response.json();
    document.getElementById('comments').innerHTML = data.map(c =>
      `<div class="comment">
         <h3>${c.name}</h3>
         <p><i>${c.email}</i></p>
         <p>${c.body}</p>
       </div>`
    ).join('');
  } catch (error) {
    console.error('Error:', error);
  }
}
loadComments();

// 3. Модальне вікно через 1 хвилину
const modal = document.getElementById('modal');
setTimeout(() => {
  modal.style.display = 'flex';
}, 60000);
document.getElementById('close-modal').addEventListener('click', () => {
  modal.style.display = 'none';
});
document.getElementById('open-modal').addEventListener('click', () => {
  modal.style.display = 'flex';
});

// 5. Лабораторна № 6: надсилання форми на власний Node.js-сервер (Koa)
const form = document.getElementById('contact-form');
const statusEl = document.getElementById('form-status');

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const data = {
    name: form.elements.name.value,
    email: form.elements.email.value,
    subject: form.elements.subject.value,
    message: form.elements.message.value,
    topic: form.elements.topic.value // додаткове поле варіанта 8
  };

  statusEl.className = 'form-status';
  statusEl.textContent = 'Надсилання...';

  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const result = await response.json();

    if (response.ok && result.ok) {
      statusEl.classList.add('success');
      statusEl.textContent = `${result.message} (id: ${result.id})`;
      form.reset(); // очищуємо форму лише після успіху
    } else {
      statusEl.classList.add('error');
      statusEl.textContent = `Помилка ${response.status}: ${result.error}`;
    }
  } catch (error) {
    statusEl.classList.add('error');
    statusEl.textContent = 'Не вдалося з\'єднатися із сервером.';
    console.error('Error:', error);
  }
});

// 4. Тема день/ніч
const body = document.body;
const hours = new Date().getHours();
let theme = (hours >= 7 && hours < 21) ? 'light' : 'dark';

function applyTheme() {
  body.classList.toggle('dark', theme === 'dark');
}
applyTheme();

document.getElementById('theme-toggle').addEventListener('click', () => {
  theme = (theme === 'light') ? 'dark' : 'light';
  applyTheme();
});