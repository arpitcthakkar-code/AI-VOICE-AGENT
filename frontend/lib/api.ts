import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL + "/api/v1",
  timeout: 30_000,
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("access_token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;

export const authApi = {
  register: (data: { email: string; password: string; full_name: string }) =>
    api.post("/auth/register", data),
  login: (data: { email: string; password: string }) =>
    api.post("/auth/login", data),
};

export const meetingApi = {
  create: (data: { title: string; is_recorded: boolean }) =>
    api.post("/meetings/", data),
  get: (roomCode: string) => api.get(`/meetings/${roomCode}`),
  join: (roomCode: string) => api.post(`/meetings/${roomCode}/join`),
  end: (roomCode: string) => api.post(`/meetings/${roomCode}/end`),
  list: () => api.get("/meetings/"),
};

export const voiceApi = {
  uploadSample: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post("/voice/clone", form);
  },
  getProfile: () => api.get("/voice/profile"),
};

export const transcriptApi = {
  getSummary: (meetingId: string) =>
    api.get(`/transcripts/${meetingId}/summary`),
  exportTxt: (meetingId: string) =>
    api.get(`/transcripts/${meetingId}/export/txt`, { responseType: "blob" }),
};

export const adminApi = {
  getUsers: () => api.get("/admin/users"),
  banUser: (userId: string) => api.patch(`/admin/users/${userId}/ban`),
  getAnalytics: () => api.get("/admin/analytics"),
};
