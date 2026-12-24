import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import courseApi from "../api/courseApi";
import "../styles/course-detail.css";

function getData(response) {
    return response?.data ?? response;
}

function formatDuration(seconds) {
    const minutes = Math.floor(Number(seconds || 0) / 60);
    const hours = Math.floor(minutes / 60);

    return hours > 0
        ? `${hours} giờ ${minutes % 60} phút`
        : `${minutes} phút`;
}

export default function StudentCourseDetail() {

    const { id } = useParams();

    const [course, setCourse] = useState(null);
    const [lessons, setLessons] = useState([]);
    const [enrolled, setEnrolled] = useState(false);

    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {

        let active = true;

        const loadData = async () => {

            try {

                const [courseRes, lessonRes, enrollRes] =
                    await Promise.all([
                        courseApi.getById(id),
                        courseApi.getLessons(id),
                        courseApi.checkEnrollment(id)
                    ]);

                if (!active) return;

                const courseData = getData(courseRes);
                const lessonData = getData(lessonRes);
                const enrollData = getData(enrollRes);

                setCourse(
                    courseData.course ?? courseData
                );

                setLessons(
                    Array.isArray(lessonData)
                        ? lessonData
                        : lessonData.lessons ??
                          lessonData.items ?? []
                );

                setEnrolled(
                    enrollData === true ||
                    enrollData?.isEnrolled === true ||
                    enrollData?.enrolled === true
                );

            } catch (err) {

                console.error(err);

                if (active) {
                    setError(
                        "Không thể tải thông tin khóa học."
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

    }, [id]);

    const handleEnrollment = async () => {

        if (processing) return;

        if (
            enrolled &&
            !window.confirm(
                "Bạn có chắc muốn hủy đăng ký khóa học?"
            )
        ) {
            return;
        }

        setProcessing(true);
        setError("");
        setSuccess("");

        try {

            if (enrolled) {

                await courseApi.cancelEnrollment(id);

                setEnrolled(false);

                setCourse((old) => ({
                    ...old,
                    totalStudents: Math.max(
                        0,
                        Number(old.totalStudents || 0) - 1
                    )
                }));

                setSuccess(
                    "Hủy đăng ký khóa học thành công!"
                );

            } else {

                await courseApi.enroll(id);

                setEnrolled(true);

                setCourse((old) => ({
                    ...old,
                    totalStudents:
                        Number(old.totalStudents || 0) + 1
                }));

                setSuccess(
                    "Đăng ký khóa học thành công!"
                );

            }

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Thao tác thất bại. Vui lòng thử lại."
            );

        } finally {

            setProcessing(false);

        }

    };

    const sortedLessons = [...lessons].sort(
        (a, b) =>
            Number(a.orderIndex ?? a.lessonOrder ?? a.order ?? 0) -
            Number(b.orderIndex ?? b.lessonOrder ?? b.order ?? 0)
    );

    const totalDuration = lessons.reduce(
        (sum, lesson) =>
            sum + Number(
                lesson.duration ||
                lesson.durationSeconds || 0
            ),
        0
    );

    if (loading) {

        return (
            <div className="course-detail-loading">

                <div className="spinner-border text-primary">
                </div>

                <p>Đang tải thông tin khóa học...</p>

            </div>
        );

    }

    if (!course) {

        return (
            <div className="alert alert-danger">

                {error || "Không tìm thấy khóa học."}

                <Link
                    to="/student/courses"
                    className="btn btn-primary ms-3"
                >
                    Quay lại
                </Link>

            </div>
        );

    }

    return (

        <div className="course-detail-page">

            <Link
                to="/student/courses"
                className="course-back"
            >

                <i className="bi bi-arrow-left"></i>

                Quay lại danh sách khóa học

            </Link>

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

            {/* Banner khóa học */}

            <div className="course-detail-banner">

                <span className="course-detail-tag">

                    {course.subjectName ||
                        course.subject?.subjectName ||
                        "Khóa học trực tuyến"}

                </span>

                <h1>
                    {course.courseName ||
                        course.title ||
                        course.name}
                </h1>

                <p>{course.description}</p>

                <div className="course-banner-info">

                    <span>
                        <i className="bi bi-person-circle"></i>

                        {course.instructorName ||
                            course.instructor?.fullName ||
                            "Giảng viên LearningHub"}
                    </span>

                    <span>
                        <i className="bi bi-play-circle"></i>
                        {lessons.length} bài học
                    </span>

                    <span>
                        <i className="bi bi-people"></i>
                        {course.totalStudents || 0} học viên
                    </span>

                    <span>
                        <i className="bi bi-clock"></i>
                        {formatDuration(totalDuration)}
                    </span>

                </div>

            </div>

            <div className="course-detail-grid">

                <div>

                    {/* Giới thiệu */}

                    <div className="course-detail-panel">

                        <h5>
                            <i className="bi bi-info-circle"></i>
                            Giới thiệu khóa học
                        </h5>

                        <p>
                            {course.description ||
                                "Chưa có mô tả khóa học."}
                        </p>

                    </div>

                    {/* Danh sách bài học */}

                    <div className="course-detail-panel">

                        <h5>
                            <i className="bi bi-list-ul"></i>
                            Nội dung khóa học
                        </h5>

                        <div className="course-lesson-summary">

                            {lessons.length} bài học
                            {" • "}
                            {formatDuration(totalDuration)}

                        </div>

                        {sortedLessons.length === 0 ? (

                            <div className="text-center text-muted py-4">
                                Khóa học chưa có bài giảng.
                            </div>

                        ) : (

                            sortedLessons.map((lesson, index) => (

                                <div
                                    className="course-lesson-row"
                                    key={lesson.lessonId}
                                >

                                    <div className="course-lesson-icon">

                                        <i className={
                                            enrolled
                                                ? "bi bi-play-circle"
                                                : "bi bi-lock"
                                        }></i>

                                    </div>

                                    <div className="course-lesson-title">

                                        <strong>
                                            Bài {index + 1}:{" "}
                                            {lesson.lessonName ||
                                                lesson.lessonTitle ||
                                                lesson.title ||
                                                lesson.name}
                                        </strong>

                                        <small>Video bài giảng</small>

                                    </div>

                                    <span className="course-lesson-time">

                                        {formatDuration(
                                            lesson.duration ||
                                            lesson.durationSeconds
                                        )}

                                    </span>

                                    {enrolled ? (

                                        <Link
                                            to={`/student/courses/${id}/learn/${lesson.lessonId}`}
                                            className="btn btn-sm btn-outline-primary"
                                        >
                                            Vào học
                                        </Link>

                                    ) : (

                                        <i className="bi bi-lock-fill text-muted"></i>

                                    )}

                                </div>

                            ))

                        )}

                    </div>

                </div>

                {/* Đăng ký khóa học */}

                <div>

                    <div className="course-enroll-card">

                        <div className="course-enroll-cover">

                            <i className="bi bi-mortarboard-fill"></i>

                        </div>

                        <div className="course-enroll-body">

                            <h2>Miễn phí</h2>

                            {enrolled && (

                                <div className="alert alert-success">

                                    <i className="bi bi-check-circle me-2"></i>

                                    Bạn đã đăng ký khóa học

                                </div>

                            )}

                            {enrolled && sortedLessons.length > 0 && (

                                <Link
                                    to={`/student/courses/${id}/learn/${sortedLessons[0].lessonId}`}
                                    className="btn btn-primary w-100 mb-3"
                                >

                                    <i className="bi bi-play-circle me-2"></i>

                                    Bắt đầu học

                                </Link>

                            )}

                            <button
                                type="button"
                                disabled={processing}
                                onClick={handleEnrollment}
                                className={
                                    enrolled
                                        ? "btn btn-outline-danger w-100"
                                        : "btn btn-primary w-100"
                                }
                            >

                                <i className={
                                    enrolled
                                        ? "bi bi-x-circle me-2"
                                        : "bi bi-plus-circle me-2"
                                }></i>

                                {processing
                                    ? "Đang xử lý..."
                                    : enrolled
                                        ? "Hủy đăng ký"
                                        : "Đăng ký khóa học"}

                            </button>

                            <hr />

                            <h6>Khóa học bao gồm:</h6>

                            <div className="course-benefit">
                                <i className="bi bi-play-circle"></i>
                                {lessons.length} video bài giảng
                            </div>

                            <div className="course-benefit">
                                <i className="bi bi-clock"></i>
                                {formatDuration(totalDuration)}
                            </div>

                            <div className="course-benefit">
                                <i className="bi bi-laptop"></i>
                                Học trực tuyến
                            </div>

                            <div className="course-benefit">
                                <i className="bi bi-bar-chart"></i>
                                Theo dõi tiến độ học tập
                            </div>

                            <div className="course-benefit">
                                <i className="bi bi-phone"></i>
                                Học trên nhiều thiết bị
                            </div>

                        </div>

                    </div>

                </div>

            </div>

        </div>

    );

}