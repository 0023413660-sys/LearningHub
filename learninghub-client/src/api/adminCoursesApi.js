import axiosClient from "./axiosClient";

const adminCoursesApi = {
  getAll: () =>
    axiosClient.get("/Courses/admin/all"),

  getById: (id) =>
    axiosClient.get(`/Courses/${id}`),

  create: (data) =>
    axiosClient.post("/Courses", data),

  update: (id, data) =>
    axiosClient.put(`/Courses/${id}`, data),

  delete: (id) =>
    axiosClient.delete(`/Courses/${id}`),

  getSubjects: () =>
    axiosClient.get("/Subjects"),

  getLessons: (courseId) =>
    axiosClient.get(`/Lessons/course/${courseId}`),
};

export default adminCoursesApi;