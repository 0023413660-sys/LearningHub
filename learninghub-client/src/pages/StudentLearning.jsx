import { useEffect, useState } from "react";
import {
    Link,
    useParams,
    useNavigate
} from "react-router-dom";

import learningApi from "../api/learningApi";
import "../styles/learning.css";

function getData(response) {
    return response?.data ?? response;
}

function getTitle(lesson) {
    return lesson?.lessonName ||
        lesson?.lessonTitle ||
        lesson?.title ||
        lesson?.name ||
        "Bài học";
}

function formatDuration(seconds) {
    return `${Math.floor(Number(seconds || 0) / 60)} phút`;
}

function getYoutubeEmbed(url) {

    if (!url) return null;

    try {

        const parsed = new URL(url);

        let videoId = "";

        if (parsed.hostname === "youtu.be") {
            videoId = parsed.pathname.split("/")[1];
        }

        if (
            ["youtube.com", "www.youtube.com",
                "m.youtube.com"].includes(parsed.hostname)
        ) {
            videoId =
                parsed.searchParams.get("v") ||
                parsed.pathname.split("/")[2];
        }

        return /^[a-zA-Z0-9_-]{11}$/.test(videoId)
            ? `https://www.youtube.com/embed/${videoId}`
            : null;

    } catch {
        return null;
    }
}

export default function StudentLearning() {

    const { id, lessonId } = useParams();
    const navigate = useNavigate();

    const [course, setCourse] = useState(null);
    const [lessons, setLessons] = useState([]);
    const [lesson, setLesson] = useState(null);

    const [completedIds, setCompletedIds] = useState([]);

    const [loadedKey, setLoadedKey] = useState("");
    const [processing, setProcessing] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const pageKey = `${id}/${lessonId}`;
    const loading = loadedKey !== pageKey;

    useEffect(() => {

        let active = true;

        async function loadData() {

            try {

                const enrollmentRes =
                    await learningApi.checkEnrollment(id);

                const enrollment = getData(enrollmentRes);

                if (!active) return;

                const enrolled =
                    enrollment === true ||
                    enrollment?.isEnrolled === true ||
                    enrollment?.enrolled === true;

                if (!enrolled) {

                    navigate(`/student/courses/${id}`, {
                        replace: true
                    });

                    return;
                }

                const [
                    courseRes,
                    lessonsRes,
                    lessonRes,
                    progressRes
                ] = await Promise.all([

                    learningApi.getCourse(id),

                    learningApi.getLessons(id),

                    learningApi.getLesson(lessonId),

                    learningApi.getProgress(id)

                ]);

                if (!active) return;

                const courseData = getData(courseRes);
                const lessonsData = getData(lessonsRes);
                const lessonData = getData(lessonRes);
                const progressData = getData(progressRes);

                const list = Array.isArray(lessonsData)
                    ? lessonsData
                    : lessonsData.lessons ??
                      lessonsData.items ?? [];

                const sorted = [...list].sort(
                    (a, b) =>
                        Number(a.orderIndex ??
                            a.lessonOrder ?? a.order ?? 0) -
                        Number(b.orderIndex ??
                            b.lessonOrder ?? b.order ?? 0)
                );

                if (!sorted.some(
                    item => Number(item.lessonId) === Number(lessonId)
                )) {
                    throw new Error(
                        "Bài học không thuộc khóa học này."
                    );
                }

                const progressList = Array.isArray(progressData)
                    ? progressData
                    : progressData.lessons ??
                      progressData.progressList ??
                      progressData.learningProgress ??
                      progressData.items ??
                      (Array.isArray(progressData.progress)
                          ? progressData.progress
                          : []);

                setCourse(courseData.course ?? courseData);

                setLessons(sorted);

                setLesson(lessonData.lesson ?? lessonData);

                setCompletedIds(
                    progressList
                        .filter(item => item.isCompleted === true)
                        .map(item => Number(item.lessonId))
                );

                setError("");
                setSuccess("");

            } catch (err) {

                console.error(err);

                if (active) {
                    setCourse(null);
                    setLesson(null);
                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        "Không thể tải bài học."
                    );
                }

            } finally {

                if (active) {
                    setLoadedKey(`${id}/${lessonId}`);
                }

            }

        }

        loadData();

        return () => {
            active = false;
        };

    }, [id, lessonId, navigate]);

    const currentIndex = lessons.findIndex(
        item => Number(item.lessonId) === Number(lessonId)
    );

    const previousLesson =
        currentIndex > 0
            ? lessons[currentIndex - 1]
            : null;

    const nextLesson =
        currentIndex >= 0 &&
        currentIndex < lessons.length - 1
            ? lessons[currentIndex + 1]
            : null;

    const isCompleted = completedIds.includes(
        Number(lessonId)
    );

    const completedCount = lessons.filter(
        item => completedIds.includes(Number(item.lessonId))
    ).length;

    const progress = lessons.length > 0
        ? Math.round(
            completedCount / lessons.length * 100
        )
        : 0;

    async function handleComplete() {

        if (processing || isCompleted) return;

        setProcessing(true);
        setError("");
        setSuccess("");

        try {

            await learningApi.completeLesson(
                lessonId,
                true
            );

            setCompletedIds(old => [
                ...new Set([...old, Number(lessonId)])
            ]);

            setSuccess(
                completedCount + 1 === lessons.length
                    ? "Chúc mừng! Bạn đã hoàn thành khóa học."
                    : "Đã hoàn thành bài học!"
            );

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Không thể cập nhật tiến độ."
            );

        } finally {

            setProcessing(false);

        }
    }

    if (loading) {

        return (
            <div className="learning-loading">

                <div className="spinner-border text-primary">
                </div>

                <p>Đang tải bài giảng...</p>

            </div>
        );

    }

    if (!lesson || !course) {

        return (
            <div className="alert alert-danger">

                {error || "Không tìm thấy bài học."}

                <Link
                    to={`/student/courses/${id}`}
                    className="btn btn-primary ms-3"
                >
                    Quay lại khóa học
                </Link>

            </div>
        );

    }

    const videoUrl = lesson.videoUrl || "";

    const youtubeUrl = getYoutubeEmbed(videoUrl);

    const isDirectVideo =
        /^https?:\/\//i.test(videoUrl) &&
        /\.(mp4|webm|ogg)(?:[?#].*)?$/i.test(videoUrl);

    return (

        <div className="learning-page">

            <Link
                to={`/student/courses/${id}`}
                className="learning-back"
            >

                <i className="bi bi-arrow-left"></i>

                Quay lại khóa học

            </Link>

            {/* Tiêu đề và tiến độ */}

            <div className="learning-banner">

                <div>

                    <small>KHÔNG GIAN HỌC TRỰC TUYẾN</small>

                    <h1>
                        {course.courseName ||
                            course.title ||
                            course.name}
                    </h1>

                    <p>
                        Tiếp tục học tập và nâng cao kiến thức
                        cùng LearningHub.
                    </p>

                </div>

                <div className="learning-progress">

                    <div className="learning-progress-label">

                        <span>Tiến độ học tập</span>

                        <strong>{progress}%</strong>

                    </div>

                    <div className="learning-progress-track">

                        <div
                            className="learning-progress-fill"
                            style={{ width: `${progress}%` }}
                        ></div>

                    </div>

                    <small>
                        {completedCount}/{lessons.length}
                        {" "}bài học hoàn thành
                    </small>

                </div>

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

            <div className="learning-grid">

                {/* Khu vực xem video */}

                <div className="learning-main">

                    <div className="learning-video">

                        {youtubeUrl ? (

                            <iframe
                                src={youtubeUrl}
                                title={getTitle(lesson)}
                                allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                            ></iframe>

                        ) : isDirectVideo ? (

                            <video
                                key={videoUrl}
                                src={videoUrl}
                                controls
                            ></video>

                        ) : (

                            <div className="learning-no-video">

                                <i className="bi bi-play-circle"></i>

                                <h4>Video bài giảng</h4>

                                <p>
                                    Bài học chưa có đường dẫn
                                    video hợp lệ.
                                </p>

                            </div>

                        )}

                    </div>

                    <div className="learning-panel">

                        <div className="learning-lesson-header">

                            <div>

                                <small>
                                    Bài {currentIndex + 1}
                                </small>

                                <h3>{getTitle(lesson)}</h3>

                                <span className="text-muted">

                                    <i className="bi bi-clock me-2"></i>

                                    {formatDuration(
                                        lesson.duration ||
                                        lesson.durationSeconds
                                    )}

                                </span>

                            </div>

                            {isCompleted && (

                                <span className="badge bg-success">

                                    <i className="bi bi-check-circle me-1"></i>

                                    Đã hoàn thành

                                </span>

                            )}

                        </div>

                        <hr />

                        <div className="learning-controls">

                            <button
                                className="btn btn-outline-secondary"
                                disabled={!previousLesson || processing}
                                onClick={() => navigate(
                                    `/student/courses/${id}/learn/${previousLesson.lessonId}`
                                )}
                            >

                                <i className="bi bi-arrow-left me-2"></i>

                                Bài trước

                            </button>

                            <button
                                className={
                                    isCompleted
                                        ? "btn btn-success"
                                        : "btn btn-primary"
                                }
                                disabled={processing || isCompleted}
                                onClick={handleComplete}
                            >

                                <i className="bi bi-check-circle me-2"></i>

                                {processing
                                    ? "Đang lưu..."
                                    : isCompleted
                                        ? "Đã hoàn thành"
                                        : "Đánh dấu hoàn thành"}

                            </button>

                            <button
                                className="btn btn-outline-primary"
                                disabled={!nextLesson || processing}
                                onClick={() => navigate(
                                    `/student/courses/${id}/learn/${nextLesson.lessonId}`
                                )}
                            >

                                Bài tiếp theo

                                <i className="bi bi-arrow-right ms-2"></i>

                            </button>

                        </div>

                    </div>

                    <div className="learning-panel">

                        <h5>

                            <i className="bi bi-journal-text me-2"></i>

                            Nội dung bài học

                        </h5>

                        <p className="learning-description">

                            {lesson.description ||
                                lesson.content ||
                                "Hãy xem video và thực hành nội dung bài giảng."}

                        </p>

                    </div>

                </div>

                {/* Danh sách bài học */}

                <div className="learning-sidebar">

                    <div className="learning-sidebar-header">

                        <h5>

                            <i className="bi bi-list-ul me-2"></i>

                            Nội dung khóa học

                        </h5>

                        <small>
                            {completedCount}/{lessons.length}
                            {" "}bài hoàn thành
                        </small>

                    </div>

                    <div className="learning-lesson-list">

                        {lessons.map((item, index) => {

                            const active =
                                Number(item.lessonId) ===
                                Number(lessonId);

                            const completed =
                                completedIds.includes(
                                    Number(item.lessonId)
                                );

                            return (

                                <button
                                    key={item.lessonId}
                                    disabled={processing}
                                    className={
                                        `learning-lesson-item ${active ? "active" : ""}`
                                    }
                                    onClick={() => navigate(
                                        `/student/courses/${id}/learn/${item.lessonId}`
                                    )}
                                >

                                    <div className={
                                        `learning-lesson-status ${completed ? "completed" : ""}`
                                    }>

                                        <i className={
                                            completed
                                                ? "bi bi-check-circle-fill"
                                                : "bi bi-play-circle"
                                        }></i>

                                    </div>

                                    <div className="learning-lesson-info">

                                        <strong>

                                            Bài {index + 1}:{" "}

                                            {getTitle(item)}

                                        </strong>

                                        <small>

                                            {formatDuration(
                                                item.duration ||
                                                item.durationSeconds
                                            )}

                                        </small>

                                    </div>

                                </button>

                            );

                        })}

                    </div>

                    {progress === 100 && (

                        <div className="learning-congratulations">

                            <i className="bi bi-trophy-fill"></i>

                            <h6>Chúc mừng bạn!</h6>

                            <p>
                                Bạn đã hoàn thành toàn bộ khóa học.
                            </p>

                        </div>

                    )}

                </div>

            </div>

        </div>

    );
}