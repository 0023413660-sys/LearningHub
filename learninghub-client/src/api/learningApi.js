import axiosClient from "./axiosClient";

const learningApi = {

    getCourse(courseId) {
        return axiosClient.get(`/Courses/${courseId}`);
    },

    getLessons(courseId) {
        return axiosClient.get(`/Lessons/course/${courseId}`);
    },

    getLesson(lessonId) {
        return axiosClient.get(`/Lessons/${lessonId}`);
    },

    checkEnrollment(courseId) {
        return axiosClient.get(
            `/Enrollments/check/${courseId}`
        );
    },

    getProgress(courseId) {
        return axiosClient.get(
            `/LearningProgress/course/${courseId}`
        );
    },

    completeLesson(lessonId, isCompleted = true) {
        return axiosClient.post("/LearningProgress", {
            lessonId: Number(lessonId),
            isCompleted: isCompleted
        });
    },

    continueLearning(courseId) {
        return axiosClient.get(
            `/LearningProgress/continue/${courseId}`
        );
    }

};

export default learningApi;