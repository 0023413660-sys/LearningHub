import axiosClient from "./axiosClient";

const adminDownloadsApi = {
    // Lấy danh sách lịch sử tải xuống
    getAll(params = {}) {
        return axiosClient.get("/Downloads/admin/all", {
            params,
        });
    },

    // Thống kê lượt tải xuống
    getStatistics() {
        return axiosClient.get(
            "/Downloads/admin/statistics"
        );
    },

    // Tài liệu được tải nhiều nhất
    getTopDocuments() {
        return axiosClient.get(
            "/Downloads/admin/top-documents"
        );
    },
};

export default adminDownloadsApi;