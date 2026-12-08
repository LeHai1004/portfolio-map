import { createBrowserRouter } from "react-router-dom";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import ProjectFormPage from "./features/projects/ProjectFormPage";
import ProjectDetailPage from "./features/projects/ProjectDetailPage";
import MyProjectsPage from "./features/projects/MyProjectsPage";
import CompanyProfilePage from "./features/company/CompanyProfilePage";
import InboxPage from "./features/company/InboxPage";
import SavedProjectsPage from "./features/company/SavedProjectsPage";
import SentPage from "./features/company/SentPage";
import AuthProvider from "./features/auth/AuthContext";
import LoginPage from "./features/auth/LoginPage";
import ProtectedRoute from "./features/auth/ProtectedRoute";
import RegisterPage from "./features/auth/RegisterPage";
import ProfilePage from "./features/auth/ProfilePage";
import AdminPage from "./features/admin/AdminPage";
import PublicProfilePage from "./features/users/PublicProfilePage";

export const router = createBrowserRouter([
  {
    element: <AuthProvider />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
      {
        path: "/",
        element: <Layout />,
        children: [
          { index: true, element: <HomePage /> },
          {
            path: "profile",
            element: (
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            ),
          },
          {
            path: "projects/new",
            element: (
              <ProtectedRoute allowedRoles={["Student"]}>
                <ProjectFormPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "projects/:id/edit",
            element: (
              <ProtectedRoute allowedRoles={["Student"]}>
                <ProjectFormPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "my-projects",
            element: (
              <ProtectedRoute allowedRoles={["Student"]}>
                <MyProjectsPage />
              </ProtectedRoute>
            ),
          },
          { path: "projects/:id", element: <ProjectDetailPage /> },
          { path: "users/:id", element: <PublicProfilePage /> },
          { path: "companies/:id", element: <CompanyProfilePage /> },
          {
            path: "inbox",
            element: (
              <ProtectedRoute allowedRoles={["Student"]}>
                <InboxPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "saved",
            element: (
              <ProtectedRoute allowedRoles={["Company", "Student"]}>
                <SavedProjectsPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "sent",
            element: (
              <ProtectedRoute allowedRoles={["Company"]}>
                <SentPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "admin",
            element: (
              <ProtectedRoute allowedRoles={["Admin"]}>
                <AdminPage />
              </ProtectedRoute>
            ),
          },
        ],
      },
    ],
  },
]);
