
import axiosClient from "./axiosClient";

const dashboardApi = {
  getOverview: () => axiosClient.get("/Dashboard/overview"),

  getMonthlyStatistics: () =>
    axiosClient.get("/Dashboard/monthly-statistics"),

  getDocumentStatus: () =>
    axiosClient.get("/Dashboard/document-status"),

  getDocumentsBySubject: () =>
    axiosClient.get("/Dashboard/documents-by-subject"),

  getTopDocuments: () =>
    axiosClient.get("/Dashboard/top-documents"),

  getTopCourses: () =>
    axiosClient.get("/Dashboard/top-courses"),

  getRecentUsers: () =>
    axiosClient.get("/Dashboard/recent-users"),

  getPendingDocuments: () =>
    axiosClient.get("/Dashboard/pending-documents"),
};

export default dashboardApi;
