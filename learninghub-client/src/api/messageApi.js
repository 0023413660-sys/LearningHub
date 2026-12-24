import axiosClient from "./axiosClient";

const messageApi = {

    getContacts() {
        return axiosClient.get("/Messages/contacts");
    },

    getInbox() {
        return axiosClient.get("/Messages/inbox");
    },

    getSent() {
        return axiosClient.get("/Messages/sent");
    },

    getConversation(userId) {
        return axiosClient.get(
            `/Messages/conversation/${userId}`
        );
    },

    sendMessage(receiverId, content) {
        return axiosClient.post("/Messages", {
            receiverId: Number(receiverId),
            content: content
        });
    },

    markAsRead(messageId) {
        return axiosClient.put(
            `/Messages/read/${messageId}`
        );
    },

    markAllAsRead() {
        return axiosClient.put("/Messages/read-all");
    },

    getUnreadCount() {
        return axiosClient.get("/Messages/unread-count");
    }

};

export default messageApi;