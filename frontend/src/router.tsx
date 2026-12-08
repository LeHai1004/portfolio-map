import { lazy, Suspense, type ReactNode } from "react";
import { Box, CircularProgress } from "@mui/material";
import { createBrowserRouter } from "react-router-dom";
import Layout from "./components/Layout";
import AuthProvider from "./features/auth/AuthContext";
import ProtectedRoute from "./features/auth/ProtectedRoute";

const HomePage = lazy(() => import("./pages/HomePage"));
const ProjectFormPage = lazy(() => import("./features/projects/ProjectFormPage"));
const ProjectDetailPage = lazy(() => import("./features/projects/ProjectDetailPage"));
const MyProjectsPage = lazy(() => import("./features/projects/MyProjectsPage"));
const CompanyProfilePage = lazy(() => import("./features/company/CompanyProfilePage"));
const InboxPage = lazy(() => import("./features/company/InboxPage"));
const SavedProjectsPage = lazy(() => import("./features/company/SavedProjectsPage"));
const SentPage = lazy(() => import("./features/company/SentPage"));
const LoginPage = lazy(() => import("./features/auth/LoginPage"));
const RegisterPage = lazy(() => import("./features/auth/RegisterPage"));
const ProfilePage = lazy(() => import("./features/auth/ProfilePage"));
const AdminPage = lazy(() => import("./features/admin/AdminPage"));
const PublicProfilePage = lazy(() => import("./features/users/PublicProfilePage"));

function lazyPage(content: ReactNode) {
  return (
    <Suspense
      fallback={
        <Box
          role="status"
          aria-label="Đang tải trang"
          sx={{ display: "grid", placeItems: "center", minHeight: 160 }}
        >
          <CircularProgress size={24} />
        </Box>
      }
    >
      {content}
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    element: <AuthProvider />,
    children: [
      { path: "/login", element: lazyPage(<LoginPage />) },
      { path: "/register", element: lazyPage(<RegisterPage />) },
      {
        path: "/",
        element: <Layout />,
        children: [
          { index: true, element: lazyPage(<HomePage />) },
          {
            path: "profile",
            element: (
              <ProtectedRoute>
                {lazyPage(<ProfilePage />)}
              </ProtectedRoute>
            ),
          },
          {
            path: "projects/new",
            element: (
              <ProtectedRoute allowedRoles={["Student"]}>
                {lazyPage(<ProjectFormPage />)}
              </ProtectedRoute>
            ),
          },
          {
            path: "projects/:id/edit",
            element: (
              <ProtectedRoute allowedRoles={["Student"]}>
                {lazyPage(<ProjectFormPage />)}
              </ProtectedRoute>
            ),
          },
          {
            path: "my-projects",
            element: (
              <ProtectedRoute allowedRoles={["Student"]}>
                {lazyPage(<MyProjectsPage />)}
              </ProtectedRoute>
            ),
          },
          { path: "projects/:id", element: lazyPage(<ProjectDetailPage />) },
          { path: "users/:id", element: lazyPage(<PublicProfilePage />) },
          { path: "companies/:id", element: lazyPage(<CompanyProfilePage />) },
          {
            path: "inbox",
            element: (
              <ProtectedRoute allowedRoles={["Student"]}>
                {lazyPage(<InboxPage />)}
              </ProtectedRoute>
            ),
          },
          {
            path: "saved",
            element: (
              <ProtectedRoute allowedRoles={["Company", "Student"]}>
                {lazyPage(<SavedProjectsPage />)}
              </ProtectedRoute>
            ),
          },
          {
            path: "sent",
            element: (
              <ProtectedRoute allowedRoles={["Company"]}>
                {lazyPage(<SentPage />)}
              </ProtectedRoute>
            ),
          },
          {
            path: "admin",
            element: (
              <ProtectedRoute allowedRoles={["Admin"]}>
                {lazyPage(<AdminPage />)}
              </ProtectedRoute>
            ),
          },
        ],
      },
    ],
  },
]);
