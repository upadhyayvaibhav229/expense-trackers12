import api from "./api";

const unwrap = (r) => r.data;

export const authApi = {
  register: (body) => api.post("/auth/register", body).then(unwrap),
  login: (body) => api.post("/auth/login", body).then(unwrap),
  me: () => api.get("/auth/me").then(unwrap),
  updateProfile: (body) => api.put("/auth/me", body).then(unwrap),
  logout: () => api.post("/auth/logout").then(unwrap),
};

// JSON by default; multipart only when a file is attached.
function txPayload(data) {
  const { attachment, ...rest } = data;
  if (!rest.isRecurring) delete rest.recurrence;
  if (!attachment) return rest;
  const fd = new FormData();
  Object.entries(rest).forEach(([k, v]) => v !== undefined && v !== null && fd.append(k, v));
  fd.append("attachment", attachment);
  return fd;
}

const clean = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined));

export const txApi = {
  list: (params) => api.get("/transactions", { params: clean(params) }).then(unwrap),
  create: (data) => api.post("/transactions", txPayload(data)).then(unwrap),
  update: (id, data) => api.put(`/transactions/${id}`, txPayload(data)).then(unwrap),
  remove: (id) => api.delete(`/transactions/${id}`).then(unwrap),
  downloadAttachment: (id) =>
    api.get(`/transactions/${id}/attachment`, { responseType: "blob" }).then(unwrap),
  exportCsv: (params) =>
    api.get("/transactions/export", { params: clean(params), responseType: "blob" }).then(unwrap),
};

export const categoryApi = {
  list: () => api.get("/categories").then(unwrap),
  create: (body) => api.post("/categories", body).then(unwrap),
  remove: (id) => api.delete(`/categories/${id}`).then(unwrap),
};

export const accountApi = {
  list: () => api.get("/accounts").then(unwrap),
  create: (body) => api.post("/accounts", body).then(unwrap),
  update: (id, body) => api.put(`/accounts/${id}`, body).then(unwrap),
  remove: (id) => api.delete(`/accounts/${id}`).then(unwrap),
};

export const budgetApi = {
  get: (month) => api.get("/budgets", { params: { month } }).then(unwrap),
  upsert: (body) => api.put("/budgets", body).then(unwrap),
  remove: (id) => api.delete(`/budgets/${id}`).then(unwrap),
};

export const goalApi = {
  list: () => api.get("/goals").then(unwrap),
  create: (body) => api.post("/goals", body).then(unwrap),
  contribute: (id, body) => api.post(`/goals/${id}/contributions`, body).then(unwrap),
  update: (id, body) => api.put(`/goals/${id}`, body).then(unwrap),
  remove: (id) => api.delete(`/goals/${id}`).then(unwrap),
};

export const analyticsApi = {
  summary: (month, asOfDate) => api.get("/analytics/summary", { params: clean({ month, asOfDate }) }).then(unwrap),
  get: (range, asOfDate) => api.get("/analytics", { params: clean({ range, asOfDate }) }).then(unwrap),
  monthly: (params) => api.get("/analytics/monthly", { params: clean(params) }).then(unwrap),
  categories: (params) => api.get("/analytics/categories", { params: clean(params) }).then(unwrap),
};
