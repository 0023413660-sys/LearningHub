import axiosClient from "./axiosClient";

const courseApi = {

    getAll() {
        return axiosClient.get("/Courses");
    },

    getById(courseId) {
        return axiosClient.get(
            `/Courses/${courseId}`
        );
    },

    getSubjects() {
        return axiosClient.get("/Subjects");
    },

    getLessons(courseId) {
        return axiosClient.get(
            `/Lessons/course/${courseId}`
        );
    },

    enroll(courseId) {
        return axiosClient.post("/Enrollments", {
            courseId: Number(courseId)
        });
    },

    checkEnrollment(courseId) {
        return axiosClient.get(
            `/Enrollments/check/${courseId}`
        );
    },

    cancelEnrollment(courseId) {
        return axiosClient.delete(
            `/Enrollments/${courseId}`
        );
    },

    getMyCourses() {
        return axiosClient.get(
            "/Enrollments/my-courses"
        );
    }

};

export default courseApi;