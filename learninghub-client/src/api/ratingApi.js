import axiosClient from "./axiosClient";

const ratingApi = {
    getByDocument(documentId) {
        return axiosClient.get(
            `/Ratings/document/${documentId}`
        );
    },

    create(data) {
        return axiosClient.post("/Ratings", data);
    },

    update(ratingId, data) {
        return axiosClient.put(
            `/Ratings/${ratingId}`,
            data
        );
    },

    remove(ratingId) {
        return axiosClient.delete(
            `/Ratings/${ratingId}`
        );
    }
};

export default ratingApi;