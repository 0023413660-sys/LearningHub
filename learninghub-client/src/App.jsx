
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
} from "react-router-dom";

import { AuthProvider } from "./contexts/AuthContext";
import useAuth from "./contexts/useAuth";
import ProtectedRoute from "./routes/ProtectedRoute";

// Layout
import StudentLayout from "./layouts/StudentLayout";
import AdminLayout from "./layouts/AdminLayout";

// Trang công khai
import Login from "./pages/Login";
import Register from "./pages/Register";
import Forbidden from "./pages/Forbidden";
import NotFound from "./pages/NotFound";

// Trang sinh viên
import StudentHome from "./pages/StudentHome";
import StudentDocuments from "./pages/StudentDocuments";
import StudentDocumentDetail from "./pages/StudentDocumentDetail";
import StudentUploadDocument from "./pages/StudentUploadDocument";
import StudentMyDocuments from "./pages/StudentMyDocuments";
import StudentFavorites from "./pages/StudentFavorites";
import StudentDownloads from "./pages/StudentDownloads";
import StudentCourses from "./pages/StudentCourses";
import StudentCourseDetail from "./pages/StudentCourseDetail";
import StudentLearning from "./pages/StudentLearning";
import StudentMyCourses from "./pages/StudentMyCourses";
import StudentMessages from "./pages/StudentMessages";
import StudentNotifications from "./pages/StudentNotifications";
import StudentProfile from "./pages/StudentProfile";

// Trang quản trị Admin
import AdminHome from "./pages/AdminHome";
import AdminUsers from "./pages/AdminUsers";
import AdminDocuments from "./pages/AdminDocuments";
import AdminPendingDocuments from "./pages/AdminPendingDocuments";
import AdminSubjects from "./pages/AdminSubjects";
import AdminCategories from "./pages/AdminCategories";
import AdminCourses from "./pages/AdminCourses";
import AdminLessons from "./pages/AdminLessons";
import AdminComments from "./pages/AdminComments";
import AdminReports from "./pages/AdminReports";
import AdminDownloads from "./pages/AdminDownloads";
import AdminMessages from "./pages/AdminMessages";
import AdminNotifications from "./pages/AdminNotifications";
import AdminExcel from "./pages/AdminExcel";

// Hồ sơ Admin
import AdminProfile from "./pages/AdminProfile";


// Điều hướng theo quyền tài khoản
function HomeRedirect() {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center vh-100">
                <div className="spinner-border text-primary"></div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    const role = String(user.role || user.roleName || "")
        .trim()
        .toLowerCase();

    if (role === "admin") {
        return <Navigate to="/admin" replace />;
    }

    if (role === "student") {
        return <Navigate to="/student" replace />;
    }

    return <Navigate to="/403" replace />;
}


export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>

                    {/* Trang mặc định */}
                    <Route
                        path="/"
                        element={<HomeRedirect />}
                    />

                    {/* Trang công khai */}
                    <Route
                        path="/login"
                        element={<Login />}
                    />

                    <Route
                        path="/register"
                        element={<Register />}
                    />


                    {/* ================================= */}
                    {/*          TRANG SINH VIÊN          */}
                    {/* ================================= */}

                    <Route
                        element={<ProtectedRoute roles={["Student"]} />}
                    >
                        <Route
                            path="/student"
                            element={<StudentLayout />}
                        >

                            <Route
                                index
                                element={<StudentHome />}
                            />

                            <Route
                                path="documents"
                                element={<StudentDocuments />}
                            />

                            <Route
                                path="documents/:id"
                                element={<StudentDocumentDetail />}
                            />

                            <Route
                                path="upload"
                                element={<StudentUploadDocument />}
                            />

                            <Route
                                path="my-documents"
                                element={<StudentMyDocuments />}
                            />

                            <Route
                                path="favorites"
                                element={<StudentFavorites />}
                            />

                            <Route
                                path="downloads"
                                element={<StudentDownloads />}
                            />

                            <Route
                                path="courses"
                                element={<StudentCourses />}
                            />

                            <Route
                                path="courses/:id"
                                element={<StudentCourseDetail />}
                            />

                            <Route
                                path="courses/:id/learn/:lessonId"
                                element={<StudentLearning />}
                            />

                            <Route
                                path="my-courses"
                                element={<StudentMyCourses />}
                            />

                            <Route
                                path="messages"
                                element={<StudentMessages />}
                            />

                            <Route
                                path="notifications"
                                element={<StudentNotifications />}
                            />

                            <Route
                                path="profile"
                                element={<StudentProfile />}
                            />

                        </Route>
                    </Route>


                    {/* ================================= */}
                    {/*           TRANG ADMIN             */}
                    {/* ================================= */}

                    <Route
                        element={<ProtectedRoute roles={["Admin"]} />}
                    >
                        <Route
                            path="/admin"
                            element={<AdminLayout />}
                        >

                            {/* Tổng quan */}
                            <Route
                                index
                                element={<AdminHome />}
                            />

                            {/* Quản lý người dùng */}
                            <Route
                                path="users"
                                element={<AdminUsers />}
                            />

                            {/* Quản lý tài liệu */}
                            <Route
                                path="documents"
                                element={<AdminDocuments />}
                            />

                            {/* Xét duyệt tài liệu */}
                            <Route
                                path="pending-documents"
                                element={<AdminPendingDocuments />}
                            />

                            {/* Quản lý môn học */}
                            <Route
                                path="subjects"
                                element={<AdminSubjects />}
                            />

                            {/* Quản lý danh mục */}
                            <Route
                                path="categories"
                                element={<AdminCategories />}
                            />

                            {/* Quản lý khóa học */}
                            <Route
                                path="courses"
                                element={<AdminCourses />}
                            />

                            {/* Quản lý bài giảng */}
                            <Route
                                path="lessons"
                                element={<AdminLessons />}
                            />

                            {/* Quản lý bình luận */}
                            <Route
                                path="comments"
                                element={<AdminComments />}
                            />

                            {/* Quản lý báo cáo */}
                            <Route
                                path="reports"
                                element={<AdminReports />}
                            />

                            {/* Lịch sử tải xuống */}
                            <Route
                                path="downloads"
                                element={<AdminDownloads />}
                            />

                            {/* Quản lý tin nhắn */}
                            <Route
                                path="messages"
                                element={<AdminMessages />}
                            />

                            {/* Quản lý thông báo */}
                            <Route
                                path="notifications"
                                element={<AdminNotifications />}
                            />

                            {/* Quản lý Excel */}
                            <Route
                                path="excel"
                                element={<AdminExcel />}
                            />

                            {/* Hồ sơ cá nhân Admin */}
                            <Route
                                path="profile"
                                element={<AdminProfile />}
                            />

                        </Route>
                    </Route>


                    {/* Trang lỗi */}
                    <Route
                        path="/403"
                        element={<Forbidden />}
                    />

                    <Route
                        path="*"
                        element={<NotFound />}
                    />

                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}
