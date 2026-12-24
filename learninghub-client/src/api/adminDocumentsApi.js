import axiosClient from "./axiosClient";

const adminDocumentsApi = {
  getAll: () =>
    axiosClient.get("/Documents/admin/all"),

  getPending: () =>
    axiosClient.get("/Documents/pending"),

  getById: (id) =>
    axiosClient.get(`/Documents/admin/${id}`),

  approve: (id) =>
    axiosClient.put(`/Documents/approve/${id}`),

  reject: (id) =>
    axiosClient.put(`/Documents/reject/${id}`),

  update: (id, data) =>
    axiosClient.put(`/Documents/${id}`, data),

  remove: (id) =>
    axiosClient.delete(`/Documents/${id}`),

  download: (id) =>
    axiosClient.get(`/Documents/admin/download/${id}`, {
      responseType: "blob",
    }),

  getSubjects: () =>
    axiosClient.get("/Subjects"),

  getCategories: () =>
    axiosClient.get("/Categories"),
};

export default adminDocumentsApi;