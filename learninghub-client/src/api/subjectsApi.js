import axiosClient from "./axiosClient";

const subjectsApi = {
    getAll: () => axiosClient.get("/Subjects"),

    getById: (id) => axiosClient.get(`/Subjects/${id}`),

    create: (data) => axiosClient.post("/Subjects", data),

    update: (id, data) =>
        axiosClient.put(`/Subjects/${id}`, data),

    remove: (id) =>
        axiosClient.delete(`/Subjects/${id}`),
};

export default subjectsApi;