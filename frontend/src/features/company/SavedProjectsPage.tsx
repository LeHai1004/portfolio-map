import { useState, type KeyboardEvent, type MouseEvent } from "react";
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
  IconButton,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  SvgIcon,
  Typography,
} from "@mui/material";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/authContextStore";
import { getSavedProjects, removeSavedProject, type SavedProjectDto } from "../../api/savedProjectsApi";
import { toAbsoluteUrl } from "../../api/toAbsoluteUrl";
import type { ProjectSummaryDto } from "../../api/projectsApi";

function BookmarkIcon({ filled = false }: { filled?: boolean }) {
  return <SvgIcon aria-hidden="true"><path d={filled ? "M17 3H7a2 2 0 0 0-2 2v17l7-3 7 3V5a2 2 0 0 0-2-2Z" : "M17 3H7a2 2 0 0 0-2 2v17l7-3 7 3V5a2 2 0 0 0-2-2Zm0 16-5-2.18L7 19V5h10v14Z"} /></SvgIcon>;
}

function ProjectGlyph({ type }: { type: ProjectSummaryDto["type"] }) {
  const paths: Record<ProjectSummaryDto["type"], string> = {
    Web: "M3 4h18v13H3zm2 2v9h14V6zm5 13h4v2h-4z",
    Mobile: "M17 1H7a2 2 0 0 0-2 2v18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2zm-1 19H8V4h8z",
    Game: "M7 7h10a5 5 0 0 1 4.8 6.4l-1 3.2a2 2 0 0 1-3.3.9L15 15H9l-2.5 2.5a2 2 0 0 1-3.3-.9l-1-3.2A5 5 0 0 1 7 7z",
    AI: "M12 2l1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6z",
    Other: "M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z",
  };
  return <SvgIcon sx={{ fontSize: 52, color: "common.white" }} aria-hidden="true"><path d={paths[type]} /></SvgIcon>;
}

function SavedProjectCard({ project, onOpen, onRemove, removing }: {
  project: ProjectSummaryDto;
  onOpen: () => void;
  onRemove: () => void;
  removing: boolean;
}) {
  const theme = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen();
    }
  };
  const stopCardClick = (event: MouseEvent<HTMLElement>) => event.stopPropagation();
  const imageUrl = project.thumbnailUrl ? toAbsoluteUrl(project.thumbnailUrl) : null;

  return (
    <Card
      role="link"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={handleKeyDown}
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        borderRadius: 2,
        border: 1,
        borderColor: "divider",
        boxShadow: "none",
        overflow: "hidden",
        cursor: "pointer",
        transition: "transform 180ms ease, border-color 150ms ease",
        "&:hover": { transform: "translateY(-4px)", boxShadow: theme.shadows[6], borderColor: alpha(theme.palette.primary.main, 0.3) },
        "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:hover": { transform: "none" } },
      }}
    >
      <Box sx={{ position: "relative", height: 180, flexShrink: 0, overflow: "hidden", background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})` }}>
        {imageUrl && !imageFailed ? (
          <CardMedia component="img" image={imageUrl} alt={`Ảnh dự án ${project.title}`} onError={() => setImageFailed(true)} sx={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : <Box sx={{ width: "100%", height: "100%", display: "grid", placeItems: "center" }}><ProjectGlyph type={project.type} /></Box>}
        <Chip size="small" label={project.type === "Other" ? "Khác" : project.type} sx={{ position: "absolute", top: 12, left: 12, bgcolor: (currentTheme) => alpha(currentTheme.palette.background.paper, 0.9), fontWeight: 600, backdropFilter: "blur(8px)" }} />
      </Box>
      <CardContent sx={{ p: 2.5, flexGrow: 1 }}>
        <Typography variant="h6" component="h2" sx={{ fontWeight: 600, display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden" }}>{project.title}</Typography>
        <Typography variant="body2" sx={{ mt: 1, color: "text.secondary" }}>{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(new Date(project.createdAt))}</Typography>
      </CardContent>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, px: 2.5, py: 1.5, borderTop: 1, borderColor: "divider" }}>
        <Typography variant="body2" sx={{ color: "primary.main", fontWeight: 600 }}>Xem dự án</Typography>
        <IconButton
          aria-label={`Bỏ lưu ${project.title}`}
          disabled={removing}
          onClick={(event) => { stopCardClick(event); onRemove(); }}
          sx={{ color: "primary.main", transition: "transform 150ms ease", "&:hover": { transform: "translateY(-1px)", bgcolor: (currentTheme) => alpha(currentTheme.palette.primary.main, 0.08) }, "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:hover": { transform: "none" } } }}
        >
          <BookmarkIcon filled />
        </IconButton>
      </Box>
    </Card>
  );
}

export default function SavedProjectsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const query = useQuery({ queryKey: ["saved-projects"], queryFn: () => getSavedProjects(1, 50) });
  const removeMutation = useMutation({
    mutationFn: removeSavedProject,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["saved-projects"] });
    },
    onError: () => setNotice("Không thể bỏ lưu dự án. Vui lòng thử lại."),
  });

  if (query.isPending) {
    return <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}><Stack spacing={3}><Skeleton width={280} height={48} /><Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" }, gap: 3 }}>{[0, 1, 2].map((item) => <Card key={item}><Skeleton variant="rectangular" height={180} /><CardContent><Skeleton width="65%" height={32} /><Skeleton width="35%" /></CardContent></Card>)}</Box></Stack></Container>;
  }

  if (query.isError) {
    return <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}><Alert severity="error" action={<Button color="inherit" size="small" onClick={() => query.refetch()}>Thử lại</Button>}>Không thể tải danh sách dự án đã lưu.</Alert></Container>;
  }

  const savedProjects: SavedProjectDto[] = query.data.items;
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Stack spacing={3}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>Dự án đã lưu</Typography>
              <Chip size="small" label={`${query.data.totalItems} dự án`} sx={{ bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1), color: "primary.main", fontWeight: 600 }} />
            </Stack>
            <Typography variant="body2" sx={{ mt: 0.5, color: "text.secondary" }}>
              {user?.role === "Student" ? "Dự án bạn lưu để tham khảo" : "Dự án bạn quan tâm để liên hệ thực tập"}
            </Typography>
          </Box>
        </Box>
        {savedProjects.length === 0 ? (
          <Paper variant="outlined" sx={{ py: 7, px: 2, textAlign: "center", borderRadius: 3 }}>
            <Avatar sx={{ width: 64, height: 64, mx: "auto", mb: 2, bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1), color: "primary.main" }}><BookmarkIcon /></Avatar>
            <Typography variant="h6">Bạn chưa lưu dự án nào</Typography>
            <Typography variant="body2" sx={{ mt: 0.75, mb: 2.5, color: "text.secondary" }}>Lưu dự án bạn quan tâm để xem lại sau.</Typography>
            <Button component={RouterLink} to="/" variant="contained">Khám phá bản đồ</Button>
          </Paper>
        ) : (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" }, gap: 3 }}>
            {savedProjects.map(({ project }) => (
              <SavedProjectCard key={project.id} project={project} onOpen={() => navigate(`/projects/${project.id}`)} onRemove={() => removeMutation.mutate(project.id)} removing={removeMutation.isPending && removeMutation.variables === project.id} />
            ))}
          </Box>
        )}
      </Stack>
      <Snackbar open={Boolean(notice)} autoHideDuration={5000} onClose={() => setNotice(null)} message={notice} />
    </Container>
  );
}
