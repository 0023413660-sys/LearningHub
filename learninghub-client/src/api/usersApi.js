
import axiosClient from "./axiosClient";

const usersApi = {
  getAll: (params = {}) =>
    axiosClient.get("/Users", {
      params: {
        page: 1,
        pageSize: 10,
        ...params,
      },
    }),

  getById: (id) =>
    axiosClient.get(`/Users/${id}`),

  getStatistics: () =>
    axiosClient.get("/Users/statistics"),

  updateStatus: (id, isActive) =>
    axiosClient.put(`/Users/${id}/status`, {
      isActive,
    }),

  updateRole: (id, roleId) =>
    axiosClient.put(`/Users/${id}/role`, {
      roleId,
    }),
};

export default usersApi;
