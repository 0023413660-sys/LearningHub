import axiosClient from "./axiosClient";

const categoriesApi = {
  getAll: () =>
    axiosClient.get("/Categories"),

  getById: (id) =>
    axiosClient.get(`/Categories/${id}`),

  create: (data) =>
    axiosClient.post("/Categories", data),

  update: (id, data) =>
    axiosClient.put(`/Categories/${id}`, data),

  delete: (id) =>
    axiosClient.delete(`/Categories/${id}`),

  search: (keyword) =>
    axiosClient.get("/Categories/search", {
      params: { keyword },
    }),
};

export default categoriesApi;