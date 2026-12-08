import { AppBar, Avatar, Badge, Box, Button, Menu, MenuItem, SvgIcon, Toolbar, Typography } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { alpha, type Theme } from "@mui/material/styles";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { getInbox } from "../api/contactsApi";
import { getMyProjects, getNewCommentCount, initializeSeenCommentCounts } from "../api/projectsApi";
import { useAuth } from "../features/auth/authContextStore";

const menuButtonSx = (active: boolean) => (theme: Theme) => ({
  position: "relative",
  minWidth: 0,
  px: { xs: 1, sm: 1.5 },
  color: active ? theme.palette.primary.main : theme.palette.text.secondary,
  fontSize: {
    xs: theme.typography.caption.fontSize ?? theme.typography.fontSize,
    sm: theme.typography.button.fontSize ?? theme.typography.fontSize,
  },
  fontWeight: 500,
  textTransform: "none",
  "&::after": {
    content: '""',
    position: "absolute",
    left: theme.spacing(1),
    right: theme.spacing(1),
    bottom: theme.spacing(0.35),
    height: "2px",
    bgcolor: theme.palette.primary.main,
    transform: `scaleX(${active ? 1 : 0})`,
    transformOrigin: "center",
    transition: "transform 200ms ease",
  },
  "&:hover::after": {
    transform: "scaleX(1)",
  },
  "@media (prefers-reduced-motion: reduce)": {
    transition: "none",
    transform: "none",
    "&:hover": {
      transform: "none",
    },
    "&::after": {
      transition: "none",
      transform: `scaleX(${active ? 1 : 0})`,
    },
    "&:hover::after": {
      transform: `scaleX(${active ? 1 : 0})`,
    },
  },
});

const primaryButtonSx = (theme: Theme) => ({
  minWidth: 0,
  px: { xs: 1, sm: 1.5 },
  fontSize: {
    xs: theme.typography.caption.fontSize ?? theme.typography.fontSize,
    sm: theme.typography.button.fontSize ?? theme.typography.fontSize,
  },
  transition: "transform 180ms ease, opacity 180ms ease",
  "&:hover": {
    transform: "translateY(-1px)",
    boxShadow: theme.shadows[2],
  },
  "&:active": {
    transform: "scale(0.98)",
  },
  "@media (prefers-reduced-motion: reduce)": {
    transition: "none",
    transform: "none",
    "&:hover": {
      transform: "none",
    },
    "&:active": {
      transform: "none",
    },
  },
});

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const [accountAnchor, setAccountAnchor] = useState<HTMLElement | null>(null);
  const isStudent = user?.role.toLowerCase() === "student";
  const inboxQuery = useQuery({
    queryKey: ["contacts", "inbox"],
    queryFn: getInbox,
    enabled: isStudent,
    refetchInterval: isStudent ? 60_000 : false,
  });
  const myProjectsQuery = useQuery({
    queryKey: ["projects", "mine"],
    queryFn: getMyProjects,
    enabled: isStudent,
    refetchInterval: isStudent ? 60_000 : false,
  });
  const refreshInbox = inboxQuery.refetch;
  const inboxIdentity = `${user?.id ?? "guest"}:${isStudent ? "student" : "other"}`;
  const previousInboxIdentity = useRef(inboxIdentity);
  const previousPathname = useRef(location.pathname);

  useEffect(() => {
    if (previousInboxIdentity.current === inboxIdentity) return;
    previousInboxIdentity.current = inboxIdentity;
    void queryClient.resetQueries({ queryKey: ["contacts", "inbox"], exact: true });
    void queryClient.resetQueries({ queryKey: ["projects", "mine"], exact: true });
  }, [inboxIdentity, queryClient]);

  useEffect(() => {
    if (isStudent && user?.id && myProjectsQuery.data) {
      initializeSeenCommentCounts(user.id, myProjectsQuery.data.items);
    }
  }, [isStudent, myProjectsQuery.data, user?.id]);

  useEffect(() => {
    if (previousPathname.current === location.pathname) return;
    previousPathname.current = location.pathname;
    if (isStudent) void refreshInbox();
  }, [isStudent, location.pathname, refreshInbox]);

  const isInboxForCurrentUser = previousInboxIdentity.current === inboxIdentity;
  const unreadCount = isInboxForCurrentUser && inboxQuery.isSuccess
    ? inboxQuery.data.filter((message) => !message.isRead).length
    : 0;
  const newCommentCount =
    isInboxForCurrentUser &&
    isStudent &&
    user?.id &&
    myProjectsQuery.isSuccess
      ? myProjectsQuery.data.items.reduce(
          (total, project) => total + getNewCommentCount(user.id, project),
          0,
        )
      : 0;

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <AppBar
        position="static"
        color="inherit"
        elevation={0}
        sx={(theme) => ({
          color: theme.palette.text.primary,
          bgcolor: alpha(theme.palette.background.paper, 0.92),
          backdropFilter: "blur(8px)",
          borderBottom: `1px solid ${theme.palette.divider}`,
          boxShadow: theme.shadows[1],
        })}
      >
        <Toolbar
          sx={{
            flexWrap: "wrap",
            gap: { xs: 0.5, sm: 1 },
            px: { xs: 1.5, sm: 2 },
          }}
        >
          <Box
            component={Link}
            to="/"
            sx={(theme) => ({
              display: "flex",
              alignItems: "center",
              gap: 0.75,
              flexGrow: 1,
              minWidth: 0,
              color: theme.palette.text.primary,
              textDecoration: "none",
            })}
          >
            <SvgIcon
              aria-hidden="true"
              sx={(theme) => ({ color: theme.palette.primary.main })}
            >
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
            </SvgIcon>
            <Typography
              variant="h6"
              sx={(theme) => ({
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                fontSize: {
                  xs:
                    theme.typography.subtitle1.fontSize ??
                    theme.typography.fontSize,
                  sm:
                    theme.typography.h6.fontSize ??
                    theme.typography.fontSize,
                },
                fontWeight: 700,
                background: `linear-gradient(90deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                backgroundClip: "text",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              })}
            >
              Portfolio Map
            </Typography>
          </Box>
          {!user ? (
            <>
              <Button
                variant="text"
                color="inherit"
                component={Link}
                to="/login"
                aria-current={isActive("/login") ? "page" : undefined}
                sx={menuButtonSx(isActive("/login"))}
              >
                Đăng nhập
              </Button>
              <Button
                variant="contained"
                color="primary"
                component={Link}
                to="/register"
                aria-current={isActive("/register") ? "page" : undefined}
                sx={primaryButtonSx}
              >
                Đăng ký
              </Button>
            </>
          ) : (
            <>
              {user.role.toLowerCase() === "student" && (
                <>
                  <Button
                    variant="contained"
                    color="primary"
                    component={Link}
                    to="/projects/new"
                    aria-current={isActive("/projects/new") ? "page" : undefined}
                    sx={primaryButtonSx}
                  >
                    Thả ghim
                  </Button>
                  <Button
                    variant="text"
                    color="inherit"
                    component={Link}
                    to="/my-projects"
                    aria-current={isActive("/my-projects") ? "page" : undefined}
                    sx={menuButtonSx(isActive("/my-projects"))}
                  >
                    <Badge
                      color="error"
                      badgeContent={newCommentCount}
                      max={99}
                      invisible={!isStudent || !myProjectsQuery.isSuccess || newCommentCount === 0}
                      sx={(theme) => ({
                        "& .MuiBadge-badge": {
                          fontSize: theme.typography.caption.fontSize,
                          minWidth: 18,
                          height: 18,
                          px: 0.5,
                        },
                      })}
                    >
                      Dự án của tôi
                    </Badge>
                  </Button>
                  <Button
                    variant="text"
                    color="inherit"
                    component={Link}
                    to="/saved"
                    aria-current={isActive("/saved") ? "page" : undefined}
                    sx={menuButtonSx(isActive("/saved"))}
                  >
                    Đã lưu
                  </Button>
                  <Button
                    variant="text"
                    color="inherit"
                    component={Link}
                    to="/inbox"
                    aria-current={isActive("/inbox") ? "page" : undefined}
                    sx={menuButtonSx(isActive("/inbox"))}
                  >
                    <Badge
                      color="error"
                      badgeContent={unreadCount}
                      max={99}
                      invisible={!isStudent || !isInboxForCurrentUser || !inboxQuery.isSuccess || unreadCount === 0}
                      sx={(theme) => ({
                        "& .MuiBadge-badge": {
                          fontSize: theme.typography.caption.fontSize,
                          minWidth: 18,
                          height: 18,
                          px: 0.5,
                        },
                      })}
                    >
                      Hộp thư
                    </Badge>
                  </Button>
                </>
              )}
              {user.role.toLowerCase() === "admin" && (
                <Button
                  variant="text"
                  color="inherit"
                  component={Link}
                  to="/admin"
                  aria-current={isActive("/admin") ? "page" : undefined}
                  sx={menuButtonSx(isActive("/admin"))}
                >
                  Quản trị
                </Button>
              )}
              {user.role.toLowerCase() === "company" && (
                <>
                  <Button
                    variant="text"
                    color="inherit"
                    component={Link}
                    to="/saved"
                    aria-current={isActive("/saved") ? "page" : undefined}
                    sx={menuButtonSx(isActive("/saved"))}
                  >
                    Đã lưu
                  </Button>
                  <Button
                    variant="text"
                    color="inherit"
                    component={Link}
                    to="/sent"
                    aria-current={isActive("/sent") ? "page" : undefined}
                    sx={menuButtonSx(isActive("/sent"))}
                  >
                    Thư đã gửi
                  </Button>
                </>
              )}
              <Button onClick={(event) => setAccountAnchor(event.currentTarget)} aria-haspopup="menu" aria-expanded={Boolean(accountAnchor)} sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0, px: 1, color: "text.primary" }}>
                <Avatar
                  sx={(theme) => ({
                    width: 28,
                    height: 28,
                    bgcolor: alpha(theme.palette.primary.main, 0.12),
                    color: theme.palette.primary.main,
                    fontSize: theme.typography.caption.fontSize,
                    fontWeight: 500,
                  })}
                >
                  {user.fullName.trim().slice(0, 1).toUpperCase() || "?"}
                </Avatar>
                <Typography
                  variant="body2"
                  sx={{
                    display: { xs: "none", sm: "block" },
                    maxWidth: 160,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    color: "text.primary",
                  }}
                >
                  {user.fullName}
                </Typography>
              </Button>
              <Menu anchorEl={accountAnchor} open={Boolean(accountAnchor)} onClose={() => setAccountAnchor(null)}>
                <MenuItem component={Link} to="/profile" onClick={() => setAccountAnchor(null)}>Hồ sơ cá nhân</MenuItem>
                <MenuItem onClick={handleLogout}>Đăng xuất</MenuItem>
              </Menu>
            </>
          )}
        </Toolbar>
      </AppBar>
      <Box component="main" sx={{ flexGrow: 1, minHeight: 0 }}>
        <Outlet />
      </Box>
    </Box>
  );
}
