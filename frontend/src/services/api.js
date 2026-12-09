/**
 * Smart Manual — API Client
 * Complete client for every SPEC §4 endpoint.
 * Base: '/api' (Vite dev proxy → http://localhost:5000)
 * JWT from localStorage, 401 auto-logout, throws ApiError { status, message }.
 */

const BASE = '/api'
const TOKEN_KEY = 'smart-manual:token'
const USER_KEY = 'smart-manual:user'

/* -------------------------------------------------------------------------- */
/* Error class                                                                 */
/* -------------------------------------------------------------------------- */
export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

/* -------------------------------------------------------------------------- */
/* Low-level request                                                          */
/* -------------------------------------------------------------------------- */
async function request(endpoint, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY)
  const headers = {
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }

  // Don't set Content-Type for FormData (multipart) — browser sets boundary
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }

  const res = await fetch(`${BASE}${endpoint}`, {
    ...options,
    headers,
  })

  let data = null
  const ct = res.headers.get('content-type')
  if (ct && ct.includes('application/json')) {
    data = await res.json()
  }

  if (!res.ok) {
    const msg = data?.message || `HTTP ${res.status}`
    const err = new ApiError(msg, res.status, data)
    // 401 → auto-logout
    if (res.status === 401) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      // If we're not already on login, reload to trigger auth gate
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login'
      }
    }
    throw err
  }
  return data
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */
function getJson(body) {
  return body ? JSON.stringify(body) : undefined
}

/* -------------------------------------------------------------------------- */
/* Auth                                                                        */
/* -------------------------------------------------------------------------- */
export const authApi = {
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: getJson({ email, password }) }),

  register: (name, email, password) =>
    request('/auth/register', { method: 'POST', body: getJson({ name, email, password }) }),

  me: () => request('/auth/me'),

  // Local storage helpers
  saveSession: (token, user) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  },

  clearSession: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  },

  getToken: () => localStorage.getItem(TOKEN_KEY),
  getUser: () => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
    } catch {
      return null
    }
  },
  isAuthenticated: () => !!localStorage.getItem(TOKEN_KEY),
}

/* -------------------------------------------------------------------------- */
/* Manuals                                                                     */
/* -------------------------------------------------------------------------- */
export const manualsApi = {
  list: () => request('/manuals'),

  get: (id) => request(`/manuals/${id}`),

  create: (title, description) =>
    request('/manuals', { method: 'POST', body: getJson({ title, description }) }),

  update: (id, title, description) =>
    request(`/manuals/${id}`, { method: 'PUT', body: getJson({ title, description }) }),

  publish: (id, isPublished, employeeIds = []) =>
    request(`/manuals/${id}/publish`, {
      method: 'PATCH',
      body: getJson({ isPublished, employeeIds }),
    }),

  delete: (id) =>
    request(`/manuals/${id}`, { method: 'DELETE' }),

  // Upload PDF (multipart) → 202 { jobId }
  upload: (file, onProgress) => {
    const form = new FormData()
    form.append('file', file)
    return request('/manuals/upload', {
      method: 'POST',
      body: form,
      // fetch doesn't support progress natively; use XMLHttpRequest if needed
    })
  },

  // Job polling
  getJob: (jobId) => request(`/manuals/jobs/${jobId}`),

  pollJob: (jobId, onUpdate, interval = 1200) => {
    return new Promise((resolve, reject) => {
      const check = async () => {
        try {
          const job = await manualsApi.getJob(jobId)
          onUpdate?.(job)
          if (job.status === 'ready') {
            resolve(job)
          } else if (job.status === 'failed') {
            reject(new Error(job.error || 'Generation failed'))
          } else {
            setTimeout(check, interval)
          }
        } catch (e) {
          reject(e)
        }
      }
      check()
    })
  },

  // AI quizzes re-generation
  regenerateQuizzes: (id) =>
    request(`/manuals/${id}/ai-quizzes`, { method: 'POST' }),

  // Analytics
  analytics: (id) => request(`/manuals/${id}/analytics`),
}

/* -------------------------------------------------------------------------- */
/* Sections                                                                    */
/* -------------------------------------------------------------------------- */
export const sectionsApi = {
  listByManual: (manualId) => request(`/sections/manual/${manualId}`),

  search: (manualId, q) =>
    request(`/sections/search?manualId=${manualId}&q=${encodeURIComponent(q)}`),

  create: (manualId, title, content, sectionNumber, imageUrl, keyPoints = [], estimatedMinutes = 10, videoUrl) =>
    request('/sections', {
      method: 'POST',
      body: getJson({ manualId, title, content, sectionNumber, imageUrl, keyPoints, estimatedMinutes, videoUrl }),
    }),

  update: (id, payload) =>
    request(`/sections/${id}`, { method: 'PUT', body: getJson(payload) }),

  delete: (id) =>
    request(`/sections/${id}`, { method: 'DELETE' }),

  reorder: (manualId, order) =>
    request('/sections/reorder', { method: 'PATCH', body: getJson({ manualId, order }) }),
}

/* -------------------------------------------------------------------------- */
/* Quizzes                                                                     */
/* -------------------------------------------------------------------------- */
export const quizzesApi = {
  getBySection: (sectionId) => request(`/quizzes/section/${sectionId}`),

  create: (sectionId, passingScore, questions) =>
    request('/quizzes', {
      method: 'POST',
      body: getJson({ sectionId, passingScore, questions }),
    }),

  update: (id, payload) =>
    request(`/quizzes/${id}`, { method: 'PUT', body: getJson(payload) }),

  delete: (id) =>
    request(`/quizzes/${id}`, { method: 'DELETE' }),

  submit: (quizId, answers) =>
    request(`/quizzes/${quizId}/submit`, {
      method: 'POST',
      body: getJson({ answers }),
    }),

  // Non-scoring quick check for Focus Mode (no attempt saved, no progress update)
  check: (quizId, questionId, optionId) =>
    request(`/quizzes/${quizId}/check`, {
      method: 'POST',
      body: getJson({ questionId, optionId }),
    }),
}

/* -------------------------------------------------------------------------- */
/* Progress                                                                    */
/* -------------------------------------------------------------------------- */
export const progressApi = {
  // Employee: own progress + ack; Manager: all users/progress/acks
  list: () => request('/progress'),

  acknowledge: (manualId, signature) =>
    request('/progress/acknowledge', {
      method: 'POST',
      body: getJson({ manualId, signature }),
    }),

  certificate: (manualId) => request(`/progress/certificate/${manualId}`),
}

/* -------------------------------------------------------------------------- */
/* Employees / Assignments (Manager)                                           */
/* -------------------------------------------------------------------------- */
export const employeesApi = {
  list: () => request('/employees'),

  create: (name, email, password) =>
    request('/employees', { method: 'POST', body: getJson({ name, email, password }) }),
}

export const assignmentsApi = {
  myAssignments: () => request('/assignments/my'),

  create: (manualId, employeeIds) =>
    request('/assignments', { method: 'POST', body: getJson({ manualId, employeeIds }) }),
}

/* -------------------------------------------------------------------------- */
/* Dashboard                                                                   */
/* -------------------------------------------------------------------------- */
export const dashboardApi = {
  manager: () => request('/dashboard/manager'),
  employee: () => request('/dashboard/employee'),
}

/* -------------------------------------------------------------------------- */
/* AI                                                                          */
/* -------------------------------------------------------------------------- */
export const aiApi = {
  improveSection: (sectionId) =>
    request('/ai/improve-section', { method: 'POST', body: getJson({ sectionId }) }),

  generateQuiz: (sectionId) =>
    request('/ai/generate-quiz', { method: 'POST', body: getJson({ sectionId }) }),
}

/* -------------------------------------------------------------------------- */
/* Barrel export                                                               */
/* -------------------------------------------------------------------------- */
export const api = {
  auth: authApi,
  manuals: manualsApi,
  sections: sectionsApi,
  quizzes: quizzesApi,
  progress: progressApi,
  employees: employeesApi,
  assignments: assignmentsApi,
  dashboard: dashboardApi,
  ai: aiApi,
}

export default api