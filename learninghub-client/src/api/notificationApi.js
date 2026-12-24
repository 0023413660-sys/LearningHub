import axiosClient from "./axiosClient";

const notificationApi = {
    getAll(params = {}) {
        return axiosClient.get("/Notifications", {
            params
        });
    },

    getUnreadCount() {
        return axiosClient.get(
            "/Notifications/unread-count"
        );
    },

    markAsRead(id) {
        return axiosClient.put(
            `/Notifications/read/${id}`
        );
    },

    markAllAsRead() {
        return axiosClient.put(
            "/Notifications/read-all"
        );
    },

    remove(id) {
        return axiosClient.delete(
            `/Notifications/${id}`
        );
    }
};

export default notificationApi;