const API_URL = '/api';

function createError(message, fields = {}) {
  const error = new Error(message);
  error.fields = fields;
  return error;
}

async function parse(response) {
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

  if (response.status === 401 || response.status === 403) {
    throw createError('Сессия истекла. Войдите снова.');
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

async function request(path, options) {
  let response;
  try {
    response = await fetch(API_URL + path, options);
  } catch {
    throw createError('Не удалось подключиться к серверу. Проверьте, что бэкенд запущен.');
  }
  return parse(response);
}

export function login(data) {
  return request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export function register(data) {
  return request('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export function getOutgoing(token) {
  return request('/documents/outgoing', {
    headers: { Authorization: 'Bearer ' + token },
  });
}

export function getIncoming(token) {
  return request('/documents/incoming', {
    headers: { Authorization: 'Bearer ' + token },
  });
}
