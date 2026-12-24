import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import courseApi from "../api/courseApi";

import "../styles/courses.css";

function getList(response, key) {

    const data = response?.data ?? response;

    if (Array.isArray(data)) return data;

    if (Array.isArray(data?.[key])) {
        return data[key];
    }

    if (Array.isArray(data?.items)) {
        return data.items;
    }

    return [];
}

export default function StudentCourses() {

    const [courses, setCourses] = useState([]);
    const [subjects, setSubjects] = useState([]);

    const [keyword, setKeyword] = useState("");
    const [subjectId, setSubjectId] = useState("");
    const [sortBy, setSortBy] = useState("newest");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {

        let active = true;

        const loadData = async () => {

            try {

                const [courseResponse, subjectResponse] =
                    await Promise.all([
                        courseApi.getAll(),
                        courseApi.getSubjects()
                    ]);

                if (active) {

                    setCourses(
                        getList(courseResponse, "courses")
                    );

                    setSubjects(
                        getList(subjectResponse, "subjects")
                    );

                }

            } catch (err) {

                console.error(err);

                if (active) {
                    setError(
                        "Không thể tải danh sách khóa học."
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        loadData();

        return () => {
            active = false;
        };

    }, []);

    const getCourseName = (course) =>
        course.courseName ||
        course.title ||
        course.name ||
        "Khóa học trực tuyến";

    const getSubjectName = (course) =>

        course.subjectName ||
        course.subject?.subjectName ||
        subjects.find(
            (item) =>
                Number(item.subjectId) ===
                Number(course.subjectId)
        )?.subjectName ||
        "Khóa học trực tuyến";

    const filteredCourses = courses

        .filter((course) => {

            const text = keyword.trim().toLowerCase();

            const matchesKeyword =
                !text ||
                getCourseName(course)
                    .toLowerCase()
                    .includes(text) ||
                (course.description || "")
                    .toLowerCase()
                    .includes(text);

            const matchesSubject =
                !subjectId ||
                Number(course.subjectId) ===
                Number(subjectId);

            return matchesKeyword && matchesSubject;

        })

        .sort((a, b) => {

            if (sortBy === "name") {

                return getCourseName(a).localeCompare(
                    getCourseName(b),
                    "vi"
                );

            }

            if (sortBy === "popular") {

                return (
                    (b.totalStudents || 0) -
                    (a.totalStudents || 0)
                );

            }

            if (sortBy === "lessons") {

                return (
                    (b.totalLessons || 0) -
                    (a.totalLessons || 0)
                );

            }

            return (
                new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0)
            );

        });

    const totalLessons = courses.reduce(
        (sum, course) =>
            sum + Number(course.totalLessons || 0),
        0
    );

    const totalEnrollments = courses.reduce(
        (sum, course) =>
            sum + Number(course.totalStudents || 0),
        0
    );

    if (loading) {

        return (

            <div className="courses-loading">

                <div className="spinner-border text-primary">
                </div>

                <p>Đang tải danh sách khóa học...</p>

            </div>

        );

    }

    return (

        <div className="courses-page">

            {/* Banner */}

            <div className="courses-banner">

                <div>

                    <i className="bi bi-mortarboard-fill"></i>

                    <h1>Khóa học trực tuyến</h1>

                    <p>
                        Khám phá các khóa học chất lượng,
                        nâng cao kiến thức và kỹ năng
                        cùng LearningHub.
                    </p>

                </div>

                <Link
                    to="/student/my-courses"
                    className="btn btn-light"
                >

                    <i className="bi bi-book me-2"></i>

                    Khóa học của tôi

                </Link>

            </div>

            {error && (

                <div className="alert alert-danger">
                    {error}
                </div>

            )}

            {/* Thống kê */}

            <div className="courses-stats">

                <div className="courses-stat-card">

                    <div className="courses-stat-icon blue">

                        <i className="bi bi-mortarboard"></i>

                    </div>

                    <div>

                        <h3>{courses.length}</h3>

                        <p>Khóa học hiện có</p>

                    </div>

                </div>

                <div className="courses-stat-card">

                    <div className="courses-stat-icon green">

                        <i className="bi bi-play-circle"></i>

                    </div>

                    <div>

                        <h3>{totalLessons}</h3>

                        <p>Tổng số bài học</p>

                    </div>

                </div>

                <div className="courses-stat-card">

                    <div className="courses-stat-icon purple">

                        <i className="bi bi-people"></i>

                    </div>

                    <div>

                        <h3>{totalEnrollments}</h3>

                        <p>Lượt đăng ký học</p>

                    </div>

                </div>

            </div>

            {/* Bộ lọc */}

            <div className="courses-filter">

                <h5>

                    <i className="bi bi-funnel me-2"></i>

                    Tìm kiếm và bộ lọc

                </h5>

                <div className="courses-filter-row">

                    <div className="courses-search">

                        <i className="bi bi-search"></i>

                        <input
                            type="text"
                            placeholder="Nhập tên khóa học..."
                            value={keyword}
                            onChange={(e) =>
                                setKeyword(e.target.value)
                            }
                        />

                    </div>

                    <select
                        className="form-select"
                        value={subjectId}
                        onChange={(e) =>
                            setSubjectId(e.target.value)
                        }
                    >

                        <option value="">
                            Tất cả môn học
                        </option>

                        {subjects.map((subject) => (

                            <option
                                key={subject.subjectId}
                                value={subject.subjectId}
                            >

                                {subject.subjectName}

                            </option>

                        ))}

                    </select>

                    <select
                        className="form-select"
                        value={sortBy}
                        onChange={(e) =>
                            setSortBy(e.target.value)
                        }
                    >

                        <option value="newest">
                            Mới nhất
                        </option>

                        <option value="popular">
                            Phổ biến nhất
                        </option>

                        <option value="name">
                            Tên A - Z
                        </option>

                        <option value="lessons">
                            Nhiều bài học nhất
                        </option>

                    </select>

                    <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => {

                            setKeyword("");
                            setSubjectId("");
                            setSortBy("newest");

                        }}
                    >

                        <i className="bi bi-arrow-counterclockwise me-2"></i>

                        Xóa bộ lọc

                    </button>

                </div>

            </div>

            {/* Danh sách khóa học */}

            <div className="courses-heading">

                <h5>Danh sách khóa học</h5>

                <small>

                    Tìm thấy {filteredCourses.length} khóa học

                </small>

            </div>

            {filteredCourses.length === 0 ? (

                <div className="courses-empty">

                    <i className="bi bi-mortarboard"></i>

                    <h4>Không tìm thấy khóa học</h4>

                    <p>
                        Hãy thử thay đổi từ khóa
                        hoặc bộ lọc tìm kiếm.
                    </p>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => {

                            setKeyword("");
                            setSubjectId("");
                            setSortBy("newest");

                        }}
                    >

                        Xóa bộ lọc

                    </button>

                </div>

            ) : (

                <div className="courses-grid">

                    {filteredCourses.map((course) => (

                        <div
                            className="online-course-card"
                            key={course.courseId}
                        >

                            <div className="online-course-cover">

                                <i className="bi bi-mortarboard-fill"></i>

                                <span className="online-course-free">

                                    Miễn phí

                                </span>

                            </div>

                            <div className="online-course-body">

                                <small className="online-course-subject">

                                    {getSubjectName(course)}

                                </small>

                                <h5>

                                    {getCourseName(course)}

                                </h5>

                                <p className="online-course-description">

                                    {course.description ||
                                        "Chưa có mô tả khóa học."}

                                </p>

                                <div className="online-course-instructor">

                                    <i className="bi bi-person-circle"></i>

                                    {course.instructorName ||
                                        course.instructor?.fullName ||
                                        "Giảng viên LearningHub"}

                                </div>

                                <div className="online-course-stats">

                                    <span>

                                        <i className="bi bi-play-circle"></i>

                                        {course.totalLessons || 0} bài học

                                    </span>

                                    <span>

                                        <i className="bi bi-people"></i>

                                        {course.totalStudents || 0} học viên

                                    </span>

                                </div>

                                <Link
                                    to={`/student/courses/${course.courseId}`}
                                    className="btn btn-primary w-100"
                                >

                                    <i className="bi bi-eye me-2"></i>

                                    Xem khóa học

                                </Link>

                            </div>

                        </div>

                    ))}

                </div>

            )}

        </div>

    );

}