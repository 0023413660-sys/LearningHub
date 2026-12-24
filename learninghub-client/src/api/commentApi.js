import axiosClient from "./axiosClient";

const commentApi = {
    getByDocument(documentId) {
        return axiosClient.get(
            `/Comments/document/${documentId}`
        );
    },

    create(data) {
        return axiosClient.post("/Comments", data);
    },

    update(commentId, data) {
        return axiosClient.put(
            `/Comments/${commentId}`,
            data
        );
    },

    remove(commentId) {
        return axiosClient.delete(
            `/Comments/${commentId}`
        );
    }
};

export default commentApi;