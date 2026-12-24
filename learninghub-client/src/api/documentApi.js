import axiosClient from "./axiosClient";

const documentApi = {

    // Lấy danh sách tài liệu
    getAll() {
        return axiosClient.get("/Documents");
    },

    // Lấy chi tiết tài liệu
    getById(id) {
        return axiosClient.get(`/Documents/${id}`);
    },

    // Lấy danh sách môn học
    getSubjects() {
        return axiosClient.get("/Subjects");
    },

    // Lấy danh sách danh mục
    getCategories() {
        return axiosClient.get("/Categories");
    },

    // Lấy tài liệu yêu thích
    getFavorites() {
        return axiosClient.get("/Favorites");
    },

    // Thêm yêu thích
    addFavorite(documentId) {
        return axiosClient.post("/Favorites", {
            documentId
        });
    },

    // Xóa yêu thích
    removeFavorite(documentId) {
        return axiosClient.delete(
            `/Favorites/${documentId}`
        );
    },

    // Tải xuống tài liệu
    download(id) {
        return axiosClient.get(
            `/Documents/download/${id}`,
            {
                responseType: "blob"
            }
        );
    },

    // Tải lên tài liệu
    upload(formData, onUploadProgress) {
        return axiosClient.post(
            "/Documents/upload",
            formData,
            {
                headers: {
                    "Content-Type": "multipart/form-data"
                },
                onUploadProgress
            }
        );
    },

    // Lấy tài liệu của tôi
    getMyDocuments() {
        return axiosClient.get(
            "/Documents/my-documents"
        );
    },

    // Cập nhật tài liệu
    update(id, data) {
        return axiosClient.put(
            `/Documents/${id}`,
            data
        );
    },

    // Xóa tài liệu
    remove(id) {
        return axiosClient.delete(
            `/Documents/${id}`
        );
    }
};

export default documentApi;