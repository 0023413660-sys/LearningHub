import axiosClient from "./axiosClient";

const myCoursesApi = {

    getMyCourses() {
        return axiosClient.get(
            "/Enrollments/my-courses"
        );
    },

    cancelEnrollment(courseId) {
        return axiosClient.delete(
            `/Enrollments/${courseId}`
        );
    },

    continueLearning(courseId) {
        return axiosClient.get(
            `/LearningProgress/continue/${courseId}`
        );
    },

    getLessons(courseId) {
        return axiosClient.get(
            `/Lessons/course/${courseId}`
        );
    }

};

export default myCoursesApi;