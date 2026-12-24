import axiosClient from "./axiosClient";

const authApi = {
    // Đăng nhập
    login(data) {
        return axiosClient.post("/Auth/login", data);
    },

    // Đăng ký tài khoản
    register(data) {
        return axiosClient.post("/Auth/register", data);
    },

    // Lấy thông tin người dùng
    getCurrentUser() {
        return axiosClient.get("/Auth/me");
    },

    // Đổi mật khẩu
    changePassword(data) {
        return axiosClient.put("/Auth/change-password", data);
    },

    // Kiểm tra quyền Admin
    adminTest() {
        return axiosClient.get("/Auth/admin-test");
    },
};

export default authApi;