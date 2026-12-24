import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import myCoursesApi from "../api/myCoursesApi";
import "../styles/my-courses.css";

function getData(response) {
    return response?.data ?? response;
}

function normalizeCourse(item) {

    const course = item.course ?? item;

    return {
        ...course,
        courseId: course.courseId ?? item.courseId,

        courseName:
            course.courseName ||
            course.title ||
            course.name ||
            "Khóa học",

        description: course.description || "",

        subjectName:
            course.subjectName ||
            course.subject?.subjectName ||
            "Khóa học trực tuyến",

        instructorName:
            course.instructorName ||
            course.instructor?.fullName ||
            "Admin LearningHub",

        totalLessons: Number(
            course.totalLessons ??
            item.totalLessons ?? 0
        ),

        progress: Math.min(
            100,
            Math.max(
                0,
                Number(item.progress ?? course.progress ?? 0) || 0
            )
        ),

        enrolledAt:
            item.enrolledAt ||
            item.enrollmentDate ||
            item.createdAt
    };
}

export default function StudentMyCourses() {

    const navigate = useNavigate();

    const [courses, setCourses] = useState([]);
    const [keyword, setKeyword] = useState("");
    const [status, setStatus] = useState("all");

    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(null);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {

        let active = true;

        async function loadCourses() {

            try {

                const response =
                    await myCoursesApi.getMyCourses();

                const data = getData(response);

                const list = Array.isArray(data)
                    ? data
                    : data?.courses ??
                      data?.enrollments ??
                      data?.items ?? [];

                if (active) {
                    setCourses(list.map(normalizeCourse));
                }

            } catch (err) {

                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Không thể tải danh sách khóa học."
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }
        }

        loadCourses();

        return () => {
            active = false;
        };

    }, []);

    const totalCourses = courses.length;

    const completedCourses = courses.filter(
        course => course.progress >= 100
    ).length;

    const learningCourses = courses.filter(
        course => course.progress > 0 &&
                  course.progress < 100
    ).length;

    const notStartedCourses = courses.filter(
        course => course.progress === 0
    ).length;

    const filteredCourses = courses.filter(course => {

        const searchText = keyword.trim().toLowerCase();

        const matchesKeyword =
            course.courseName.toLowerCase().includes(searchText) ||
            course.description.toLowerCase().includes(searchText);

        let matchesStatus = true;

        if (status === "learning") {
            matchesStatus =
                course.progress > 0 &&
                course.progress < 100;
        }

        if (status === "completed") {
            matchesStatus = course.progress >= 100;
        }

        if (status === "not-started") {
            matchesStatus = course.progress === 0;
        }

        return matchesKeyword && matchesStatus;

    });

    async function handleContinue(course) {

        setProcessing(course.courseId);
        setError("");
        setSuccess("");

        try {

            const response =
                await myCoursesApi.continueLearning(
                    course.courseId
                );

            const data = getData(response);

            let lessonId =
                data?.nextLessonId ||
                data?.lessonId ||
                data?.nextLesson?.lessonId ||
                data?.lesson?.lessonId;

            if (!lessonId) {

                const lessonsRes =
                    await myCoursesApi.getLessons(
                        course.courseId
                    );

                const lessonsData = getData(lessonsRes);

                const list = Array.isArray(lessonsData)
                    ? lessonsData
                    : lessonsData?.lessons ??
                      lessonsData?.items ?? [];

                const sorted = [...list].sort(
                    (a, b) =>
                        Number(a.orderIndex ??
                            a.lessonOrder ?? a.order ?? 0) -
                        Number(b.orderIndex ??
                            b.lessonOrder ?? b.order ?? 0)
                );

                lessonId = sorted[0]?.lessonId;
            }

            if (lessonId) {

                navigate(
                    `/student/courses/${course.courseId}/learn/${lessonId}`
                );

            } else {

                navigate(
                    `/student/courses/${course.courseId}`
                );

            }

        } catch {

            navigate(
                `/student/courses/${course.courseId}`
            );

        } finally {

            setProcessing(null);

        }
    }

    async function handleCancel(course) {

        const confirmed = window.confirm(
            `Bạn có chắc muốn hủy đăng ký khóa học "${course.courseName}" không?`
        );

        if (!confirmed) return;

        setProcessing(course.courseId);
        setError("");
        setSuccess("");

        try {

            await myCoursesApi.cancelEnrollment(
                course.courseId
            );

            setCourses(old =>
                old.filter(item =>
                    item.courseId !== course.courseId
                )
            );

            setSuccess("Hủy đăng ký khóa học thành công!");

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Không thể hủy đăng ký khóa học."
            );

        } finally {

            setProcessing(null);

        }
    }

    function resetFilters() {
        setKeyword("");
        setStatus("all");
    }

    function getStatus(course) {

        if (course.progress >= 100) {
            return {
                text: "Đã hoàn thành",
                className: "completed"
            };
        }

        if (course.progress > 0) {
            return {
                text: "Đang học",
                className: "learning"
            };
        }

        return {
            text: "Chưa bắt đầu",
            className: "not-started"
        };
    }

    return (

        <div className="my-courses-page">

            {/* Banner */}

            <div className="my-courses-banner">

                <div>

                    <i className="bi bi-book banner-icon"></i>

                    <h1>Khóa học của tôi</h1>

                    <p>
                        Quản lý khóa học đã đăng ký và
                        theo dõi tiến độ học tập của bạn.
                    </p>

                </div>

                <Link
                    to="/student/courses"
                    className="btn btn-light"
                >
                    <i className="bi bi-plus-circle me-2"></i>
                    Khám phá khóa học
                </Link>

            </div>

            {success && (
                <div className="alert alert-success">
                    <i className="bi bi-check-circle me-2"></i>
                    {success}
                </div>
            )}

            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {/* Thống kê */}

            <div className="my-courses-stats">

                <div className="my-course-stat">

                    <div className="my-course-stat-icon blue">
                        <i className="bi bi-book"></i>
                    </div>

                    <div>
                        <h3>{totalCourses}</h3>
                        <span>Tổng khóa học</span>
                    </div>

                </div>

                <div className="my-course-stat">

                    <div className="my-course-stat-icon orange">
                        <i className="bi bi-play-circle"></i>
                    </div>

                    <div>
                        <h3>{learningCourses}</h3>
                        <span>Đang học</span>
                    </div>

                </div>

                <div className="my-course-stat">

                    <div className="my-course-stat-icon green">
                        <i className="bi bi-check-circle"></i>
                    </div>

                    <div>
                        <h3>{completedCourses}</h3>
                        <span>Đã hoàn thành</span>
                    </div>

                </div>

                <div className="my-course-stat">

                    <div className="my-course-stat-icon purple">
                        <i className="bi bi-clock-history"></i>
                    </div>

                    <div>
                        <h3>{notStartedCourses}</h3>
                        <span>Chưa bắt đầu</span>
                    </div>

                </div>

            </div>

            {/* Bộ lọc */}

            <div className="my-courses-filter">

                <h5>
                    <i className="bi bi-funnel me-2"></i>
                    Tìm kiếm và bộ lọc
                </h5>

                <div className="my-courses-filter-row">

                    <div className="my-courses-search">

                        <i className="bi bi-search"></i>

                        <input
                            type="text"
                            placeholder="Nhập tên khóa học..."
                            value={keyword}
                            onChange={e =>
                                setKeyword(e.target.value)
                            }
                        />

                    </div>

                    <select
                        className="form-select"
                        value={status}
                        onChange={e =>
                            setStatus(e.target.value)
                        }
                    >

                        <option value="all">
                            Tất cả trạng thái
                        </option>

                        <option value="learning">
                            Đang học
                        </option>

                        <option value="completed">
                            Đã hoàn thành
                        </option>

                        <option value="not-started">
                            Chưa bắt đầu
                        </option>

                    </select>

                    <button
                        className="btn btn-outline-secondary"
                        onClick={resetFilters}
                    >
                        <i className="bi bi-arrow-counterclockwise me-2"></i>
                        Xóa bộ lọc
                    </button>

                </div>

            </div>

            {/* Danh sách khóa học */}

            <div className="my-courses-section-header">

                <h5>Danh sách khóa học của tôi</h5>

                <span>
                    Tìm thấy {filteredCourses.length} khóa học
                </span>

            </div>

            {loading ? (

                <div className="my-courses-empty">

                    <div className="spinner-border text-primary">
                    </div>

                    <p>Đang tải khóa học...</p>

                </div>

            ) : filteredCourses.length === 0 ? (

                <div className="my-courses-empty">

                    <i className="bi bi-journal-bookmark"></i>

                    <h4>Không tìm thấy khóa học</h4>

                    <p>
                        Hãy khám phá và đăng ký khóa học
                        phù hợp với bạn.
                    </p>

                    <Link
                        to="/student/courses"
                        className="btn btn-primary"
                    >
                        Khám phá khóa học
                    </Link>

                </div>

            ) : (

                <div className="my-courses-grid">

                    {filteredCourses.map(course => {

                        const courseStatus = getStatus(course);

                        return (

                            <div
                                className="my-course-card"
                                key={course.courseId}
                            >

                                <div className="my-course-cover">

                                    <i className="bi bi-mortarboard-fill">
                                    </i>

                                    <span className={
                                        `my-course-badge ${courseStatus.className}`
                                    }>
                                        {courseStatus.text}
                                    </span>

                                </div>

                                <div className="my-course-body">

                                    <small className="my-course-subject">
                                        {course.subjectName}
                                    </small>

                                    <h4>{course.courseName}</h4>

                                    <p className="my-course-description">
                                        {course.description}
                                    </p>

                                    <div className="my-course-instructor">

                                        <i className="bi bi-person-circle me-2">
                                        </i>

                                        {course.instructorName}

                                    </div>

                                    <hr />

                                    <div className="my-course-progress-label">

                                        <span>Tiến độ học tập</span>

                                        <strong>
                                            {course.progress}%
                                        </strong>

                                    </div>

                                    <div className="my-course-progress">

                                        <div
                                            className={
                                                course.progress >= 100
                                                    ? "progress-completed"
                                                    : "progress-learning"
                                            }
                                            style={{
                                                width: `${course.progress}%`
                                            }}
                                        ></div>

                                    </div>

                                    <div className="my-course-meta">

                                        <span>
                                            <i className="bi bi-play-circle me-1"></i>
                                            {course.totalLessons} bài học
                                        </span>

                                        <span>
                                            <i className="bi bi-calendar3 me-1"></i>

                                            {course.enrolledAt
                                                ? new Date(
                                                    course.enrolledAt
                                                ).toLocaleDateString("vi-VN")
                                                : "Đã đăng ký"}
                                        </span>

                                    </div>

                                    {course.progress >= 100 && (

                                        <div className="my-course-completed">

                                            <i className="bi bi-trophy-fill me-2">
                                            </i>

                                            Bạn đã hoàn thành khóa học!

                                        </div>

                                    )}

                                    <div className="my-course-actions">

                                        <button
                                            className="btn btn-primary"
                                            disabled={processing !== null}
                                            onClick={() =>
                                                handleContinue(course)
                                            }
                                        >

                                            <i className="bi bi-play-circle me-2">
                                            </i>

                                            {processing === course.courseId
                                                ? "Đang xử lý..."
                                                : course.progress >= 100
                                                    ? "Học lại"
                                                    : course.progress > 0
                                                        ? "Tiếp tục học"
                                                        : "Bắt đầu học"}

                                        </button>

                                        <Link
                                            className="btn btn-outline-primary"
                                            to={`/student/courses/${course.courseId}`}
                                            title="Xem chi tiết"
                                        >
                                            <i className="bi bi-eye"></i>
                                        </Link>

                                        <button
                                            className="btn btn-outline-danger"
                                            title="Hủy đăng ký"
                                            disabled={processing !== null}
                                            onClick={() =>
                                                handleCancel(course)
                                            }
                                        >
                                            <i className="bi bi-x-circle"></i>
                                        </button>

                                    </div>

                                </div>

                            </div>

                        );

                    })}

                </div>

            )}

        </div>

    );
}