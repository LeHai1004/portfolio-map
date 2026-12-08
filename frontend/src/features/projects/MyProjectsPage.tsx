import { useEffect, useState, type KeyboardEvent, type MouseEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { alpha, useTheme } from "@mui/material/styles";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  CardMedia,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  Skeleton,
  Snackbar,
  Stack,
  SvgIcon,
  Tooltip,
  Typography,
} from "@mui/material";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import { deleteProject, getMyProjects, getNewCommentCount, initializeSeenCommentCounts, type ProjectSummaryDto } from "../../api/projectsApi";
import { toAbsoluteUrl } from "../../api/toAbsoluteUrl";
import { useAuth } from "../auth/authContextStore";

function AddIcon() {
  return <SvgIcon><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z" /></SvgIcon>;
}

function ArrowForwardIcon() {
  return <SvgIcon className="project-arrow-icon" fontSize="small" sx={{ transition: "transform 150ms ease", "@media (prefers-reduced-motion: reduce)": { transition: "none" } }}><path d="m12 4-1.4 1.4 5.6 5.6H4v2h12.2l-5.6 5.6L12 20l8-8z" /></SvgIcon>;
}

function EditOutlinedIcon() {
  return <SvgIcon fontSize="small"><path d="M3 17.3V21h3.7L17.8 9.9l-3.7-3.7zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7z" /></SvgIcon>;
}

function DeleteOutlineIcon() {
  return <SvgIcon fontSize="small"><path d="M6 7h12l-1 14H7zm3-4h6l1 2h4v2H4V5h4z" /></SvgIcon>;
}

function ProjectGlyph({ kind }: { kind: ProjectSummaryDto["type"] }) {
  const paths: Record<ProjectSummaryDto["type"], string> = {
    Web: "M3 4h18v13H3zm2 2v9h14V6zm5 13h4v2h-4z",
    Mobile: "M17 1H7a2 2 0 0 0-2 2v18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2zm-1 19H8V4h8z",
    Game: "M7 7h10a5 5 0 0 1 4.8 6.4l-1 3.2a2 2 0 0 1-3.3.9L15 15H9l-2.5 2.5a2 2 0 0 1-3.3-.9l-1-3.2A5 5 0 0 1 7 7zm1 3v2h2v2h2v-2h2v-2h-2V8h-2v2zm8 1h2v2h-2z",
    AI: "M12 2l1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z",
    Other: "M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z",
  };
  return <SvgIcon sx={{ fontSize: 56, color: "common.white" }}><path d={paths[kind]} /></SvgIcon>;
}

function ProjectCard({
  project,
  newCommentCount,
  onView,
  onEdit,
  onDelete,
}: {
  project: ProjectSummaryDto;
  newCommentCount: number;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const theme = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const thumbnailUrl = project.thumbnailUrl ? toAbsoluteUrl(project.thumbnailUrl) : null;
  const showImage = Boolean(thumbnailUrl) && !imageFailed;
  const handleCardKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onView();
    }
  };
  const stopCardClick = (event: MouseEvent<HTMLElement>) => event.stopPropagation();
  const editSx = {
    width: 36,
    height: 36,
    borderRadius: "10px",
    border: 1,
    borderColor: "divider",
    bgcolor: "background.paper",
    color: "text.secondary",
    transition: "transform 150ms ease, background-color 150ms ease, border-color 150ms ease, color 150ms ease",
    "&:hover": {
      transform: "translateY(-1px)",
      color: "primary.main",
      borderColor: "primary.main",
      bgcolor: alpha(theme.palette.primary.main, 0.08),
    },
  };
  const deleteSx = {
    ...editSx,
    "&:hover": {
      transform: "translateY(-1px)",
      color: theme.palette.error.main,
      borderColor: theme.palette.error.main,
      bgcolor: alpha(theme.palette.error.main, 0.08),
    },
  };

  return (
    <Card
      role="link"
      tabIndex={0}
      onClick={onView}
      onKeyDown={handleCardKeyDown}
      sx={{ display: "flex", flexDirection: "column", height: "100%", borderRadius: "16px", border: 1, borderColor: "divider", boxShadow: "none", overflow: "hidden", cursor: "pointer", transition: "transform 180ms ease, border-color 150ms ease", "&:hover": { transform: "translateY(-4px)", boxShadow: theme.shadows[6], borderColor: alpha(theme.palette.primary.main, 0.3) }, "&:hover .project-card-image": { transform: "scale(1.04)" }, "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:hover": { transform: "none" }, "&:hover .project-card-image": { transform: "none" } } }}
    >
      <Box sx={{ position: "relative", height: 180, flexShrink: 0, overflow: "hidden", background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})` }}>
        {showImage ? (
          <CardMedia className="project-card-image" component="img" image={thumbnailUrl ?? undefined} alt={`Ảnh dự án ${project.title}`} onError={() => setImageFailed(true)} sx={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 250ms ease", "@media (prefers-reduced-motion: reduce)": { transition: "none" } }} />
        ) : (
          <Box sx={{ width: "100%", height: "100%", display: "grid", placeItems: "center", color: theme.palette.common.white, background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})` }}>
            <ProjectGlyph kind={project.type} />
          </Box>
        )}
        <Chip size="small" label={project.type === "Other" ? "Khác" : project.type} sx={{ position: "absolute", top: 12, left: 12, bgcolor: alpha(theme.palette.background.paper, 0.9), fontWeight: 600, backdropFilter: "blur(8px)" }} />
      </Box>
      <CardContent sx={{ p: 2.5, flexGrow: 1 }}>
        <Stack spacing={1}>
          <Typography variant="h6" component="h2" sx={{ fontWeight: 600, display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden" }}>{project.title}</Typography>
          {newCommentCount > 0 && <Chip size="small" color="primary" label={`${newCommentCount} bình luận mới`} sx={{ height: 22, alignSelf: "flex-start", fontWeight: 600 }} />}
          <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
            <SvgIcon sx={{ fontSize: 16, color: "text.secondary" }}><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V9h14z" /></SvgIcon>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(new Date(project.createdAt))}</Typography>
          </Stack>
        </Stack>
      </CardContent>
      <Box sx={{ px: 2.5, py: 1.5, borderTop: 1, borderColor: "divider", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Button size="small" variant="text" onClick={(event) => { stopCardClick(event); onView(); }} className="project-view-button" endIcon={<ArrowForwardIcon />} sx={{ px: 1, "&:hover": { bgcolor: alpha(theme.palette.primary.main, 0.06) }, "&:hover .project-arrow-icon": { transform: "translateX(3px)" } }}><Box component="span">Xem chi tiết</Box></Button>
        <Box sx={{ display: "flex", gap: 1 }}>
          <Tooltip title="Sửa dự án"><IconButton size="small" aria-label={`Sửa ${project.title}`} onClick={(event) => { stopCardClick(event); onEdit(); }} sx={editSx}><EditOutlinedIcon /></IconButton></Tooltip>
          <Tooltip title="Xóa dự án"><IconButton size="small" aria-label={`Xóa ${project.title}`} onClick={(event) => { stopCardClick(event); onDelete(); }} sx={deleteSx}><DeleteOutlineIcon /></IconButton></Tooltip>
        </Box>
      </Box>
    </Card>
  );
}

function MyProjectsSkeleton() {
  return <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" }, gap: 3 }}>{[0, 1, 2].map((item) => <Card key={item}><Skeleton variant="rectangular" height={180} /><CardContent><Skeleton width="65%" height={32} /><Skeleton width="35%" /></CardContent></Card>)}</Box>;
}

export default function MyProjectsPage() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [projectToDelete, setProjectToDelete] = useState<ProjectSummaryDto | null>(null);
  const navigationState = location.state as { projectUpdated?: boolean } | null;
  const query = useQuery({ queryKey: ["projects", "mine"], queryFn: getMyProjects });

  useEffect(() => {
    if (user?.id && query.data) {
      initializeSeenCommentCounts(user.id, query.data.items);
    }
  }, [query.data, user?.id]);
  const deleteMutation = useMutation({
    mutationFn: deleteProject,
    onSuccess: async () => {
      setProjectToDelete(null);
      await queryClient.invalidateQueries({ queryKey: ["projects", "mine"] });
      await queryClient.invalidateQueries({ queryKey: ["project-detail"] });
    },
  });

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Box sx={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", gap: 2, mb: 4 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, minWidth: 0 }}>
          <Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>Dự án của tôi</Typography>
              {query.data && <Chip size="small" label={`${query.data.totalItems} dự án`} sx={{ bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1), color: "primary.main", fontWeight: 600 }} />}
            </Box>
            <Typography variant="body2" sx={{ mt: 0.5, color: "text.secondary" }}>Quản lý và giới thiệu các dự án bạn đã ghim trên bản đồ.</Typography>
          </Box>
        </Box>
        <Button component={RouterLink} to="/projects/new" variant="contained" startIcon={<AddIcon />} sx={{ flexShrink: 0, height: 44, px: 2.5 }}>Thả ghim mới</Button>
      </Box>

      <Stack spacing={3}>
        {deleteMutation.isError && <Alert severity="error">{deleteMutation.error instanceof Error ? deleteMutation.error.message : "Không thể xóa dự án. Vui lòng thử lại."}</Alert>}
        {query.isPending ? <MyProjectsSkeleton /> : query.isError ? (
          <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => query.refetch()}>Thử lại</Button>}>Không thể tải danh sách dự án. Vui lòng thử lại.</Alert>
        ) : query.data.items.length === 0 ? (
          <Card variant="outlined"><CardContent sx={{ py: 7, textAlign: "center" }}><Avatar sx={{ width: 64, height: 64, mx: "auto", mb: 2, bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1), color: "primary.main" }}><SvgIcon><path d="M10 4H2v16h20V6H12z" /></SvgIcon></Avatar><Typography variant="h6">Bạn chưa có dự án nào</Typography><Typography variant="body2" sx={{ mt: 0.75, mb: 2.5, color: "text.secondary" }}>Thả ghim dự án đầu tiên để chia sẻ với cộng đồng.</Typography><Button component={RouterLink} to="/projects/new" variant="contained">Thả ghim dự án</Button></CardContent></Card>
        ) : (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" }, gap: 3 }}>
            {query.data.items.map((project) => <ProjectCard key={project.id} project={project} newCommentCount={user?.id ? getNewCommentCount(user.id, project) : 0} onView={() => navigate(`/projects/${project.id}`)} onEdit={() => navigate(`/projects/${project.id}/edit`)} onDelete={() => { deleteMutation.reset(); setProjectToDelete(project); }} />)}
          </Box>
        )}
      </Stack>

      <Dialog open={projectToDelete !== null} onClose={() => { if (!deleteMutation.isPending) setProjectToDelete(null); }} aria-labelledby="delete-project-title">
        <DialogTitle id="delete-project-title">Xóa dự án?</DialogTitle>
        <DialogContent><DialogContentText>Bạn có chắc muốn xóa “{projectToDelete?.title}”? Thao tác này không thể hoàn tác.</DialogContentText></DialogContent>
        <DialogActions><Button onClick={() => setProjectToDelete(null)} disabled={deleteMutation.isPending}>Hủy</Button><Button color="error" variant="contained" disabled={deleteMutation.isPending || !projectToDelete} onClick={() => { if (projectToDelete) deleteMutation.mutate(projectToDelete.id); }}>{deleteMutation.isPending ? "Đang xóa..." : "Xóa dự án"}</Button></DialogActions>
      </Dialog>
      <Snackbar open={navigationState?.projectUpdated === true} autoHideDuration={5000} onClose={() => { if (navigationState?.projectUpdated) navigate(location.pathname, { replace: true, state: null }); }} message="Đã cập nhật dự án" />
    </Container>
  );
}
