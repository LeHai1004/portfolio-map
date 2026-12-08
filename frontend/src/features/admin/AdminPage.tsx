import { useState, type ComponentProps } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { alpha, keyframes, useTheme } from "@mui/material/styles";
import { Link as RouterLink } from "react-router-dom";
import { useAuth } from "../auth/authContextStore";
import {
  Alert,
  Box,
  Button,
  Chip,
  Avatar,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tabs,
  Tooltip,
  Typography,
  SvgIcon,
} from "@mui/material";
import {
  setProjectStatus,
  setUserLocked,
  getAdminProjects,
  getAdminUsers,
  type AdminProjectDto,
  type AdminUserDto,
} from "../../api/adminApi";

const PAGE_SIZE_OPTIONS = [5, 10, 25];
const fadeIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

type Confirmation =
  | { kind: "project"; item: AdminProjectDto }
  | { kind: "user"; item: AdminUserDto }
  | null;

function AdminTableSkeleton({ columns }: { columns: number }) {
  return (
    <TableContainer component={Paper} variant="outlined" sx={{ overflowX: "auto" }}>
      <Table sx={{ minWidth: 720 }}>
        <TableHead>
          <TableRow>
            {Array.from({ length: columns }, (_, index) => (
              <TableCell key={index}>
                <Skeleton width="70%" />
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {[0, 1, 2, 3].map((row) => (
            <TableRow key={row}>
              {Array.from({ length: columns }, (_, column) => (
                <TableCell key={column}>
                  <Skeleton width={column === columns - 1 ? 88 : "75%"} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function formatCreatedAt(value: string): string {
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(
    new Date(value),
  );
}

function AdminGlyph({ kind, ...props }: { kind: "admin" | "projects" | "users" | "visibility" | "hide" | "lock" | "unlock" | "empty" } & ComponentProps<typeof SvgIcon>) {
  const paths = {
    admin: "M12 2 3 6v6c0 5 3.8 9.7 9 11 5.2-1.3 9-6 9-11V6zm0 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm0 13a8 8 0 0 1-5-2c.1-2 3.3-3 5-3s4.9 1 5 3a8 8 0 0 1-5 2z",
    projects: "M10 4H2v16h20V6H12z",
    users: "M16 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm8 2c-2.7 0-8 1.3-8 4v3h16v-3c0-2.7-5.3-4-8-4zM8 13c-3 0-7 1.5-7 4v3h4v-3c0-1.7 1.2-3 3-4z",
    visibility: "M12 5c-5 0-9.3 3.1-11 7 1.7 3.9 6 7 11 7s9.3-3.1 11-7c-1.7-3.9-6-7-11-7zm0 12a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-2a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
    hide: "M2 4.3 3.3 3 21 20.7 19.7 22l-3.1-3.1a11.5 11.5 0 0 1-4.6 1.1c-5 0-9.3-3.1-11-7a12.6 12.6 0 0 1 4.1-5.1zm10 1.2c5 0 9.3 3.1 11 7a12 12 0 0 1-3.3 4.5l-3-3A5 5 0 0 0 10 7.3L8.2 5.5a12 12 0 0 1 3.8 0z",
    lock: "M18 8h-1V6a5 5 0 0 0-10 0v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zM9 6a3 3 0 0 1 6 0v2H9zm3 11a2 2 0 1 1 0-4 2 2 0 0 1 0 4z",
    unlock: "M18 8h-8V6a3 3 0 0 1 5.8-1h2.1A5 5 0 0 0 8 6v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4z",
    empty: "M4 4h16v16H4zm3 3v2h10V7zm0 4v2h10v-2zm0 4v2h6v-2z",
  };
  return <SvgIcon {...props}><path d={paths[kind]} /></SvgIcon>;
}

export default function AdminPage() {
  const { user: currentUser } = useAuth();
  const theme = useTheme();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState(0);
  const [projectPage, setProjectPage] = useState(0);
  const [userPage, setUserPage] = useState(0);
  const [projectPageSize, setProjectPageSize] = useState(10);
  const [userPageSize, setUserPageSize] = useState(10);
  const [confirmation, setConfirmation] = useState<Confirmation>(null);
  const [snackbarMessage, setSnackbarMessage] = useState("");

  const projectsQuery = useQuery({
    queryKey: ["admin", "projects", projectPage, projectPageSize],
    queryFn: () =>
      getAdminProjects({ page: projectPage + 1, pageSize: projectPageSize }),
    enabled: tab === 0,
  });
  const usersQuery = useQuery({
    queryKey: ["admin", "users", userPage, userPageSize],
    queryFn: () =>
      getAdminUsers({ page: userPage + 1, pageSize: userPageSize }),
    enabled: tab === 1,
  });

  const projectMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: number;
      status: AdminProjectDto["status"];
    }) => setProjectStatus(id, status),
    onSuccess: async (project) => {
      setConfirmation(null);
      setSnackbarMessage(
        project.status === "Hidden" ? "Đã ẩn dự án." : "Đã hiện dự án.",
      );
      await queryClient.invalidateQueries({ queryKey: ["admin", "projects"] });
    },
  });
  const userMutation = useMutation({
    mutationFn: ({ id, isLocked }: { id: string; isLocked: boolean }) =>
      setUserLocked(id, isLocked),
    onSuccess: async (user) => {
      setConfirmation(null);
      setSnackbarMessage(
        user.isLocked ? "Đã khóa tài khoản." : "Đã mở khóa tài khoản.",
      );
      await queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });

  const isMutating = projectMutation.isPending || userMutation.isPending;
  const mutationError = projectMutation.error ?? userMutation.error;

  const confirmAction = () => {
    if (confirmation?.kind === "project") {
      projectMutation.mutate({
        id: confirmation.item.id,
        status: confirmation.item.status === "Active" ? "Hidden" : "Active",
      });
    } else if (confirmation?.kind === "user") {
      userMutation.mutate({
        id: confirmation.item.id,
        isLocked: !confirmation.item.isLocked,
      });
    }
  };

  const closeConfirmation = () => {
    if (!isMutating) {
      setConfirmation(null);
      projectMutation.reset();
      userMutation.reset();
    }
  };

  return (
    <Container
      maxWidth="lg"
      sx={{
        py: { xs: 3, sm: 5 },
        animation: `${fadeIn} 200ms ease-out`,
        "@media (prefers-reduced-motion: reduce)": {
          animation: "none",
        },
      }}
    >
      <Stack spacing={3}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Box sx={{ width: 48, height: 48, display: "grid", placeItems: "center", borderRadius: 3, color: "primary.contrastText", background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})` }}>
            <AdminGlyph kind="admin" />
          </Box>
          <Box>
            <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>Quản trị</Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>Quản lý dự án và tài khoản trên Portfolio Map.</Typography>
          </Box>
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" }, gap: 2 }}>
          {[
            ...(projectsQuery.data ? [
              { label: "Tổng dự án", value: projectsQuery.data.totalItems, icon: "projects" as const, color: theme.palette.primary.main },
              { label: "Dự án đã ẩn", value: projectsQuery.data.items.filter((item) => item.status === "Hidden").length, icon: "hide" as const, color: theme.palette.warning.main },
            ] : []),
            ...(usersQuery.data ? [
              { label: "Tổng tài khoản", value: usersQuery.data.totalItems, icon: "users" as const, color: theme.palette.secondary.main },
              { label: "Tài khoản bị khóa", value: usersQuery.data.items.filter((item) => item.isLocked).length, icon: "lock" as const, color: theme.palette.error.main },
            ] : []),
          ].map((stat) => (
            <Paper key={stat.label} variant="outlined" sx={{ p: 2.25, display: "flex", alignItems: "center", gap: 1.75 }}>
              <Box sx={{ width: 42, height: 42, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: alpha(stat.color, 0.12), color: stat.color }}><AdminGlyph kind={stat.icon} /></Box>
              <Box><Typography variant="h5" sx={{ fontWeight: 700, lineHeight: 1.15 }}>{stat.value}</Typography><Typography variant="caption" sx={{ color: "text.secondary" }}>{stat.label}</Typography></Box>
            </Paper>
          ))}
        </Box>

        <Tabs
          value={tab}
          onChange={(_, value: number) => setTab(value)}
          aria-label="Danh mục quản trị"
          sx={{ borderBottom: 1, borderColor: "divider", minHeight: 48, "& .MuiTabs-indicator": { height: 3, borderRadius: 3 } }}
        >
          <Tab icon={<AdminGlyph kind="projects" />} iconPosition="start" sx={{ textTransform: "none", minHeight: 48 }} label={<Stack direction="row" spacing={1} sx={{ alignItems: "center" }}><span>Dự án</span>{projectsQuery.data && <Chip size="small" label={projectsQuery.data.totalItems} />}</Stack>} />
          <Tab icon={<AdminGlyph kind="users" />} iconPosition="start" sx={{ textTransform: "none", minHeight: 48 }} label={<Stack direction="row" spacing={1} sx={{ alignItems: "center" }}><span>Tài khoản</span>{usersQuery.data && <Chip size="small" label={usersQuery.data.totalItems} />}</Stack>} />
        </Tabs>

        {mutationError && (
          <Alert
            severity="error"
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => {
                  projectMutation.reset();
                  userMutation.reset();
                }}
              >
                Đóng
              </Button>
            }
          >
            {mutationError instanceof Error
              ? mutationError.message
              : "Không thể cập nhật. Vui lòng thử lại."}
          </Alert>
        )}

        {tab === 0 ? (
          projectsQuery.isPending ? (
            <AdminTableSkeleton columns={7} />
          ) : projectsQuery.isError ? (
            <Alert
              severity="error"
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => projectsQuery.refetch()}
                >
                  Thử lại
                </Button>
              }
            >
              Không thể tải danh sách dự án. Vui lòng thử lại.
            </Alert>
          ) : projectsQuery.data ? (
            <AdminProjectsTable
              data={projectsQuery.data.items}
              totalItems={projectsQuery.data.totalItems}
              page={projectPage}
              pageSize={projectPageSize}
              onPageChange={setProjectPage}
              onPageSizeChange={(size) => {
                setProjectPageSize(size);
                setProjectPage(0);
              }}
              onConfirm={(project) => {
                projectMutation.reset();
                setConfirmation({ kind: "project", item: project });
              }}
              onToggle={(project) => projectMutation.mutate({ id: project.id, status: "Active" })}
            />
          ) : (
            <Alert severity="error">Không có dữ liệu dự án để hiển thị.</Alert>
          )
        ) : usersQuery.isPending ? (
            <AdminTableSkeleton columns={5} />
        ) : usersQuery.isError ? (
          <Alert
            severity="error"
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => usersQuery.refetch()}
              >
                Thử lại
              </Button>
            }
          >
            Không thể tải danh sách tài khoản. Vui lòng thử lại.
          </Alert>
        ) : usersQuery.data ? (
          <AdminUsersTable
            data={usersQuery.data.items}
            totalItems={usersQuery.data.totalItems}
            page={userPage}
            pageSize={userPageSize}
            onPageChange={setUserPage}
            onPageSizeChange={(size) => {
              setUserPageSize(size);
              setUserPage(0);
            }}
            onConfirm={(user) => {
              userMutation.reset();
              setConfirmation({ kind: "user", item: user });
            }}
              onToggle={(user) => userMutation.mutate({ id: user.id, isLocked: false })}
              currentUserId={currentUser?.id}
          />
        ) : (
          <Alert severity="error">Không có dữ liệu tài khoản để hiển thị.</Alert>
        )}
      </Stack>

      <Dialog
        open={confirmation !== null}
        onClose={closeConfirmation}
        aria-labelledby="admin-confirm-title"
      >
        <DialogTitle id="admin-confirm-title">
          {confirmation?.kind === "project"
            ? confirmation.item.status === "Active"
              ? "Ẩn dự án?"
              : "Hiện dự án?"
            : confirmation?.item.isLocked
              ? "Mở khóa tài khoản?"
              : "Khóa tài khoản?"}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {confirmation?.kind === "project"
              ? `Bạn có chắc muốn ${
                  confirmation.item.status === "Active" ? "ẩn" : "hiện"
                } dự án “${confirmation.item.title}”?`
              : confirmation?.kind === "user"
                ? `Bạn có chắc muốn ${
                    confirmation.item.isLocked ? "mở khóa" : "khóa"
                  } tài khoản “${confirmation.item.fullName}”?`
                : ""}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeConfirmation} disabled={isMutating}>
            Hủy
          </Button>
          <Button
            onClick={confirmAction}
            variant="contained"
            color={
              confirmation?.kind === "project"
                ? confirmation.item.status === "Active"
                  ? "warning"
                  : "success"
                : confirmation?.kind === "user" && !confirmation.item.isLocked
                  ? "error"
                  : "success"
            }
            disabled={isMutating}
          >
            {isMutating
              ? "Đang cập nhật..."
              : confirmation?.kind === "project"
                ? confirmation.item.status === "Active"
                  ? "Ẩn dự án"
                  : "Hiện dự án"
                : confirmation?.kind === "user" && confirmation.item.isLocked
                  ? "Mở khóa"
                  : "Khóa tài khoản"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbarMessage.length > 0}
        autoHideDuration={4000}
        message={snackbarMessage}
        onClose={() => setSnackbarMessage("")}
      />
    </Container>
  );
}

function AdminProjectsTable({
  data,
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onConfirm,
  onToggle,
}: {
  data: AdminProjectDto[];
  totalItems: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onConfirm: (project: AdminProjectDto) => void;
  onToggle: (project: AdminProjectDto) => void;
}) {
  const theme = useTheme();
  const typeColors: Record<AdminProjectDto["type"], { background: string; foreground: string }> = {
    Web: { background: theme.palette.primary.main, foreground: theme.palette.primary.dark },
    Mobile: { background: theme.palette.secondary.main, foreground: theme.palette.secondary.dark },
    Game: { background: theme.palette.warning.main, foreground: theme.palette.warning.dark },
    AI: { background: theme.palette.success.main, foreground: theme.palette.success.dark },
    Other: { background: theme.palette.text.secondary, foreground: theme.palette.text.primary },
  };
  return (
    <Paper variant="outlined" sx={{ overflow: "hidden", borderRadius: 3 }}>
      <Box sx={{ px: 2.5, py: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Typography variant="h6">Dự án</Typography><Typography variant="body2" sx={{ color: "text.secondary" }}>{totalItems} kết quả</Typography>
      </Box><Divider />
      <TableContainer sx={{ overflowX: "auto" }}>
        <Table size="medium" sx={{ minWidth: 900, "& .MuiTableCell-root": { py: 1.25, borderColor: "divider" }, "& .MuiTableRow-root:hover .MuiTableCell-root": { bgcolor: alpha(theme.palette.primary.main, 0.04) } }} aria-label="Danh sách dự án">
          <TableHead>
            <TableRow>
              {["ID", "Dự án", "Loại", "Chủ sở hữu", "Ngày tạo", "Trạng thái", "Thao tác"].map((label, index) => <TableCell key={label} align={index === 6 ? "right" : "left"} sx={{ backgroundColor: theme.palette.background.paper, backgroundImage: `linear-gradient(${alpha(theme.palette.primary.main, 0.04)}, ${alpha(theme.palette.primary.main, 0.04)})`, zIndex: 2, borderBottom: `1px solid ${theme.palette.divider}`, color: "text.secondary", typography: "body2", fontWeight: 600, whiteSpace: "nowrap" }}>{label}</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {data.map((project) => (
              <TableRow key={project.id} hover>
                <TableCell><Typography variant="caption" sx={{ color: "text.secondary" }}>#{project.id}</Typography></TableCell>
                <TableCell><Button component={RouterLink} to={`/projects/${project.id}`} variant="text" color="inherit" sx={{ p: 0, minWidth: 0, fontWeight: 600, justifyContent: "flex-start", textAlign: "left" }}>{project.title}</Button></TableCell>
                <TableCell><Chip size="small" label={project.type === "Other" ? "Khác" : project.type} sx={{ bgcolor: alpha(typeColors[project.type].background, 0.12), color: typeColors[project.type].foreground, fontWeight: 600 }} /></TableCell>
                <TableCell><Stack direction="row" spacing={1} sx={{ alignItems: "center" }}><Avatar sx={{ width: 28, height: 28, bgcolor: alpha(theme.palette.primary.main, 0.12), color: "primary.main", fontSize: 13 }}>{project.ownerName.trim().charAt(0).toUpperCase() || "?"}</Avatar><Typography variant="body2">{project.ownerName}</Typography></Stack></TableCell>
                <TableCell>{formatCreatedAt(project.createdAt)}</TableCell>
                <TableCell>
                  <Chip size="small" icon={<Box sx={{ width: 7, height: 7, ml: 1, borderRadius: "50%", bgcolor: project.status === "Active" ? "success.main" : "text.disabled" }} />} label={project.status === "Active" ? "Đang hiện" : "Đã ẩn"} sx={{ bgcolor: project.status === "Active" ? alpha(theme.palette.success.main, 0.12) : alpha(theme.palette.text.disabled, 0.1), color: project.status === "Active" ? "success.dark" : "text.secondary", "& .MuiChip-icon": { mr: -0.5 } }} />
                </TableCell>
                <TableCell align="right">
                  {project.status === "Active" ? <Tooltip title="Ẩn dự án"><Button size="small" variant="outlined" color="warning" startIcon={<AdminGlyph kind="hide" />} onClick={() => onConfirm(project)}>Ẩn</Button></Tooltip> : <Tooltip title="Hiện dự án"><Button size="small" variant="outlined" color="success" startIcon={<AdminGlyph kind="visibility" />} onClick={() => onToggle(project)}>Hiện</Button></Tooltip>}
                </TableCell>
              </TableRow>
            ))}
            {data.length === 0 && (
              <TableRow>
                <TableCell colSpan={7}>
                  <Stack spacing={1} sx={{ py: 4, alignItems: "center" }}><AdminGlyph kind="empty" color="disabled" sx={{ fontSize: 36 }} /><Typography variant="body2" sx={{ color: "text.secondary" }}>Chưa có dự án nào.</Typography></Stack>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={totalItems}
        page={page}
        onPageChange={(_, nextPage) => onPageChange(nextPage)}
        rowsPerPage={pageSize}
        onRowsPerPageChange={(event) =>
          onPageSizeChange(Number(event.target.value))
        }
        rowsPerPageOptions={PAGE_SIZE_OPTIONS}
        labelRowsPerPage="Số dòng:"
        labelDisplayedRows={({ from, to, count }) =>
          `${from}–${to} / ${count !== -1 ? count : `hơn ${to}`}`
        }
      />
    </Paper>
  );
}

function AdminUsersTable({
  data,
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onConfirm,
  onToggle,
  currentUserId,
}: {
  data: AdminUserDto[];
  totalItems: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onConfirm: (user: AdminUserDto) => void;
  onToggle: (user: AdminUserDto) => void;
  currentUserId?: string;
}) {
  const theme = useTheme();
  const roleStyles: Record<string, { label: string; color: string; text: string }> = {
    Student: { label: "Sinh viên", color: theme.palette.primary.main, text: theme.palette.primary.dark },
    Company: { label: "Công ty", color: theme.palette.secondary.main, text: theme.palette.secondary.dark },
    Admin: { label: "Quản trị", color: theme.palette.error.main, text: theme.palette.error.dark },
  };
  return (
    <Paper variant="outlined" sx={{ overflow: "hidden", borderRadius: 3 }}>
      <Box sx={{ px: 2.5, py: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Typography variant="h6">Tài khoản</Typography><Typography variant="body2" sx={{ color: "text.secondary" }}>{totalItems} kết quả</Typography>
      </Box><Divider />
      <TableContainer sx={{ overflowX: "auto" }}>
        <Table size="medium" sx={{ minWidth: 800, "& .MuiTableCell-root": { py: 1.25, borderColor: "divider" }, "& .MuiTableRow-root:hover .MuiTableCell-root": { bgcolor: alpha(theme.palette.primary.main, 0.04) } }} aria-label="Danh sách tài khoản">
          <TableHead>
            <TableRow>
              {["Tài khoản", "Vai trò", "Ngày tham gia", "Trạng thái", "Thao tác"].map((label, index) => <TableCell key={label} align={index === 4 ? "right" : "left"} sx={{ backgroundColor: theme.palette.background.paper, backgroundImage: `linear-gradient(${alpha(theme.palette.primary.main, 0.04)}, ${alpha(theme.palette.primary.main, 0.04)})`, zIndex: 2, borderBottom: `1px solid ${theme.palette.divider}`, color: "text.secondary", typography: "body2", fontWeight: 600, whiteSpace: "nowrap" }}>{label}</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {data.map((user) => (
              <TableRow key={user.id} hover>
                <TableCell><Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}><Avatar sx={{ width: 32, height: 32, bgcolor: alpha(theme.palette.primary.main, 0.12), color: "primary.main", fontSize: 14 }}>{user.fullName.trim().charAt(0).toUpperCase() || "?"}</Avatar><Box><Typography variant="body2" sx={{ fontWeight: 600 }}>{user.fullName}</Typography><Typography variant="caption" sx={{ color: "text.secondary" }}>{user.email}</Typography></Box></Stack></TableCell>
                <TableCell><Chip size="small" label={roleStyles[user.role]?.label ?? user.role} sx={{ bgcolor: alpha(roleStyles[user.role]?.color ?? theme.palette.text.secondary, 0.12), color: roleStyles[user.role]?.text ?? theme.palette.text.secondary, fontWeight: 600 }} /></TableCell>
                <TableCell>{formatCreatedAt(user.createdAt)}</TableCell>
                <TableCell>
                  <Chip size="small" icon={<Box sx={{ width: 7, height: 7, ml: 1, borderRadius: "50%", bgcolor: user.isLocked ? "error.main" : "success.main" }} />} label={user.isLocked ? "Đã khóa" : "Đang hoạt động"} sx={{ bgcolor: user.isLocked ? alpha(theme.palette.error.main, 0.12) : alpha(theme.palette.success.main, 0.12), color: user.isLocked ? "error.dark" : "success.dark", "& .MuiChip-icon": { mr: -0.5 } }} />
                </TableCell>
                <TableCell align="right">
                  {user.isLocked ? <Tooltip title="Mở khóa tài khoản"><Button size="small" variant="outlined" color="success" startIcon={<AdminGlyph kind="unlock" />} onClick={() => onToggle(user)}>Mở khóa</Button></Tooltip> : user.id !== currentUserId && <Tooltip title="Khóa tài khoản"><Button size="small" variant="outlined" color="error" startIcon={<AdminGlyph kind="lock" />} onClick={() => onConfirm(user)}>Khóa</Button></Tooltip>}
                </TableCell>
              </TableRow>
            ))}
            {data.length === 0 && (
              <TableRow>
                <TableCell colSpan={5}>
                  <Stack spacing={1} sx={{ py: 4, alignItems: "center" }}><AdminGlyph kind="empty" color="disabled" sx={{ fontSize: 36 }} /><Typography variant="body2" sx={{ color: "text.secondary" }}>Chưa có tài khoản nào.</Typography></Stack>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={totalItems}
        page={page}
        onPageChange={(_, nextPage) => onPageChange(nextPage)}
        rowsPerPage={pageSize}
        onRowsPerPageChange={(event) =>
          onPageSizeChange(Number(event.target.value))
        }
        rowsPerPageOptions={PAGE_SIZE_OPTIONS}
        labelRowsPerPage="Số dòng:"
        labelDisplayedRows={({ from, to, count }) =>
          `${from}–${to} / ${count !== -1 ? count : `hơn ${to}`}`
        }
      />
    </Paper>
  );
}
