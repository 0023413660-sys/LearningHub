import "../styles/student.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useAuth from "../contexts/useAuth";
import axiosClient from "../api/axiosClient";
import DocumentCard from "../components/DocumentCard";
import CourseCard from "../components/CourseCard";

// Chuẩn hóa dữ liệu trả về từ API
const getData = (response) => {
    return response?.data ?? response;
};

// Lấy danh sách dữ liệu từ API
const getList = (response, key) => {
    const data = getData(response);

    if (Array.isArray(data)) {
        return data;
    }

    return Array.isArray(data?.[key])
        ? data[key]
        : [];
};

export default function StudentHome() {
    const { user } = useAuth();

    const [documents, setDocuments] = useState([]);
    const [courses, setCourses] = useState([]);
    const [favorites, setFavorites] = useState([]);
    const [downloads, setDownloads] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Lấy dữ liệu từ Backend
    useEffect(() => {
        let isActive = true;

        const fetchData = async () => {
            try {
                setLoading(true);
                setError("");

                const [
                    documentResponse,
                    courseResponse,
                    favoriteResponse,
                    downloadResponse
                ] = await Promise.all([
                    axiosClient.get("/Documents"),
                    axiosClient.get("/Courses"),
                    axiosClient.get("/Favorites"),
                    axiosClient.get("/Downloads/my-statistics")
                ]);

                if (!isActive) return;

                setDocuments(
                    getList(documentResponse, "documents")
                );

                setCourses(
                    getList(courseResponse, "courses")
                );

                setFavorites(
                    getList(favoriteResponse, "favorites")
                );

                const downloadData = getData(downloadResponse);

                setDownloads(
                    downloadData?.totalDownloads ?? 0
                );

            } catch (err) {
                if (!isActive) return;

                console.error("Lỗi tải dữ liệu:", err);

                setError(
                    "Không thể tải dữ liệu. Vui lòng kiểm tra kết nối API."
                );

            } finally {
                if (isActive) {
                    setLoading(false);
                }
            }
        };

        fetchData();

        return () => {
            isActive = false;
        };
    }, []);

    // Danh sách thống kê
    const stats = [
        {
            title: "Tài liệu học tập",
            value: documents.length,
            icon: "bi-file-earmark-text",
            color: "blue"
        },
        {
            title: "Khóa học trực tuyến",
            value: courses.length,
            icon: "bi-mortarboard",
            color: "green"
        },
        {
            title: "Lượt tải của tôi",
            value: downloads,
            icon: "bi-download",
            color: "orange"
        },
        {
            title: "Tài liệu yêu thích",
            value: favorites.length,
            icon: "bi-heart",
            color: "purple"
        }
    ];

    // Lấy 6 tài liệu có lượt tải cao nhất
    const featuredDocuments = [...documents]
        .sort(
            (a, b) =>
                (b.downloadCount ?? 0) -
                (a.downloadCount ?? 0)
        )
        .slice(0, 6);

    // Lấy 6 khóa học có nhiều sinh viên nhất
    const featuredCourses = [...courses]
        .sort(
            (a, b) =>
                (b.totalStudents ?? 0) -
                (a.totalStudents ?? 0)
        )
        .slice(0, 6);

    return (
        <div className="student-home">

            {/* Banner chào mừng */}
            <section className="student-banner">

                <h1>
                    Xin chào, {user?.fullName || "Sinh viên"}! 👋
                </h1>

                <p>
                    Chào mừng bạn đến với LearningHub -
                    nền tảng chia sẻ tài liệu và khóa học
                    trực tuyến dành cho sinh viên.
                    Hãy khám phá tri thức và nâng cao
                    kỹ năng mỗi ngày.
                </p>

                <div className="banner-buttons">

                    <Link
                        to="/student/documents"
                        className="btn btn-light fw-semibold"
                    >
                        <i className="bi bi-book me-2"></i>
                        Khám phá tài liệu
                    </Link>

                    <Link
                        to="/student/courses"
                        className="btn btn-outline-light"
                    >
                        <i className="bi bi-mortarboard me-2"></i>
                        Khám phá khóa học
                    </Link>

                </div>

            </section>

            {/* Hiển thị lỗi */}
            {error && (
                <div className="alert alert-danger">
                    <i className="bi bi-exclamation-circle me-2"></i>
                    {error}
                </div>
            )}

            {/* Hiển thị trạng thái tải */}
            {loading ? (
                <div className="student-loading">

                    <div
                        className="spinner-border text-primary"
                        role="status"
                    ></div>

                    <p className="mt-3">
                        Đang tải dữ liệu...
                    </p>

                </div>
            ) : !error && (
                <>

                    {/* Thống kê */}
                    <div className="student-stats">

                        {stats.map((item) => (
                            <div
                                className="stat-card"
                                key={item.title}
                            >

                                <div
                                    className={`stat-icon ${item.color}`}
                                >
                                    <i className={`bi ${item.icon}`}></i>
                                </div>

                                <div>
                                    <h3>{item.value}</h3>
                                    <p>{item.title}</p>
                                </div>

                            </div>
                        ))}

                    </div>

                    {/* Tài liệu nổi bật */}
                    <section className="student-section">

                        <div className="section-header">

                            <h2>
                                <i className="bi bi-fire text-danger me-2"></i>
                                Tài liệu nổi bật
                            </h2>

                            <Link to="/student/documents">
                                Xem tất cả
                                <i className="bi bi-arrow-right ms-2"></i>
                            </Link>

                        </div>

                        {featuredDocuments.length === 0 ? (
                            <div className="empty-state">

                                <i className="bi bi-folder2-open"></i>

                                <h5>Chưa có tài liệu</h5>

                                <p>
                                    Các tài liệu mới sẽ xuất hiện tại đây.
                                </p>

                            </div>
                        ) : (
                            <div className="document-grid">

                                {featuredDocuments.map((document) => (
                                    <DocumentCard
                                        key={document.documentId}
                                        document={document}
                                    />
                                ))}

                            </div>
                        )}

                    </section>

                    {/* Khóa học nổi bật */}
                    <section className="student-section">

                        <div className="section-header">

                            <h2>
                                <i className="bi bi-mortarboard text-primary me-2"></i>
                                Khóa học nổi bật
                            </h2>

                            <Link to="/student/courses">
                                Xem tất cả
                                <i className="bi bi-arrow-right ms-2"></i>
                            </Link>

                        </div>

                        {featuredCourses.length === 0 ? (
                            <div className="empty-state">

                                <i className="bi bi-journal-bookmark"></i>

                                <h5>Chưa có khóa học</h5>

                                <p>
                                    Các khóa học mới sẽ xuất hiện tại đây.
                                </p>

                            </div>
                        ) : (
                            <div className="course-grid">

                                {featuredCourses.map((course) => (
                                    <CourseCard
                                        key={course.courseId}
                                        course={course}
                                    />
                                ))}

                            </div>
                        )}

                    </section>

                </>
            )}

            {/* Footer */}
            <footer className="text-center text-secondary py-4 border-top">
                © 2026 LearningHub - Nền tảng học tập trực tuyến.
            </footer>

        </div>
    );
}