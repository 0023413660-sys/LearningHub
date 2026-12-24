import axiosClient from "./axiosClient";

const adminLessonsApi = {
    getAll: () => axiosClient.get("/Lessons/admin/all"),

    getCourses: () => axiosClient.get("/Courses"),

    getById: (id) => axiosClient.get(`/Lessons/${id}`),

    getByCourse: (courseId) =>
        axiosClient.get(`/Lessons/course/${courseId}`),

    create: (data) => axiosClient.post("/Lessons", data),

    update: (id, data) =>
        axiosClient.put(`/Lessons/${id}`, data),

    delete: (id) => axiosClient.delete(`/Lessons/${id}`)
};

export { adminLessonsApi };
export default adminLessonsApi;