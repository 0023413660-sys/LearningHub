import axiosClient from "./axiosClient";

const favoriteApi = {

    getAll() {
        return axiosClient.get("/Favorites");
    },

    add(documentId) {
        return axiosClient.post("/Favorites", {
            documentId: Number(documentId)
        });
    },

    remove(documentId) {
        return axiosClient.delete(
            `/Favorites/${documentId}`
        );
    },

    check(documentId) {
        return axiosClient.get(
            `/Favorites/check/${documentId}`
        );
    }

};

export default favoriteApi;