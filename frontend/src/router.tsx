import { Suspense, type ReactNode } from "react";
import { Box, CircularProgress } from "@mui/material";
import { createBrowserRouter } from "react-router-dom";
import Layout from "./components/Layout";
import AuthProvider from "./features/auth/AuthContext";
import ProtectedRoute from "./features/auth/ProtectedRoute";
import {
  AdminPage,
  CompanyDashboardPage,
  CompanyProfilePage,
  HomePage,
  InboxPage,
  LoginPage,
  MyProjectsPage,
  ProfilePage,
  ProjectDetailPage,
  ProjectFormPage,
  RegisterPage,
} from "./pages/RoutePages";

function lazyPage(content: ReactNode) {
  return (
    <Suspense
      fallback={
        <Box
          role="status"
          aria-label="Đang tải trang"
          sx={{ display: "grid", placeItems: "center", minHeight: 160 }}
        >
          <CircularProgress />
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
          { path: "companies/:id", element: lazyPage(<CompanyProfilePage />) },
          {
            path: "company/dashboard",
            element: (
              <ProtectedRoute allowedRoles={["Company"]}>
                {lazyPage(<CompanyDashboardPage />)}
              </ProtectedRoute>
            ),
          },
          {
            path: "inbox",
            element: (
              <ProtectedRoute allowedRoles={["Student"]}>
                {lazyPage(<InboxPage />)}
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
