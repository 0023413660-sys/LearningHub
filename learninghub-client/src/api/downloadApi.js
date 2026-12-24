import axiosClient from "./axiosClient";

const downloadApi = {

    getMyHistory() {
        return axiosClient.get(
            "/Downloads/my-history"
        );
    },

    getMyStatistics() {
        return axiosClient.get(
            "/Downloads/my-statistics"
        );
    },

    downloadDocument(documentId) {
        return axiosClient.get(
            `/Documents/download/${documentId}`,
            {
                responseType: "blob"
            }
        );
    }

};

export default downloadApi;