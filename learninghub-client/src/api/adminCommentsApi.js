
import axiosClient from "./axiosClient";

const adminCommentsApi = {
    // Lấy danh sách bình luận
    getAll: (params = {}) =>
        axiosClient.get("/Comments/admin/all", { params }),

    // Thống kê bình luận
    getStatistics: () =>
        axiosClient.get("/Comments/admin/statistics"),

    // Ẩn bình luận
    hide: (id) =>
        axiosClient.put(`/Comments/admin/${id}/visibility`, {
            isVisible: false
        }),

    // Khôi phục bình luận
    restore: (id) =>
        axiosClient.put(`/Comments/admin/${id}/visibility`, {
            isVisible: true
        }),

    // Xóa mềm bình luận
    delete: (id) =>
        axiosClient.delete(`/Comments/${id}`)
};

export default adminCommentsApi;
