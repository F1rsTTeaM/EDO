const API_URL = '/api';

function createError(message, fields = {}) {
  const error = new Error(message);
  error.fields = fields;
  return error;
}

async function post(path, body) {
  let response;
  try {
    response = await fetch(API_URL + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw createError('Не удалось подключиться к серверу. Проверьте, что бэкенд запущен.');
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // Тело ответа не JSON считаем, что данных нет
  }

  if (response.ok) {
    return data;
  }

  if (data && typeof data.message === 'string') {
    throw createError(data.message);
  }

  if (data && typeof data === 'object' && !('status' in data)) {
    const fields = {};
    Object.entries(data).forEach(([field, value]) => {
      if (typeof value === 'string') {
        fields[field] = value;
      }
    });
    const firstMessage = Object.values(fields)[0];
    if (firstMessage) {
      throw createError(firstMessage, fields);
    }
  }

  throw createError('Не удалось выполнить запрос. Попробуйте ещё раз.');
}

export function login(data) {
  return post('/auth/login', data);
}

export function register(data) {
  return post('/auth/register', data);
}
