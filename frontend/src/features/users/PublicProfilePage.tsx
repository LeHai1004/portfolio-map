import { isAxiosError } from "axios";
import { useQuery } from "@tanstack/react-query";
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
  Paper,
  Skeleton,
  Stack,
  SvgIcon,
  Typography,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { Link as RouterLink, useParams } from "react-router-dom";
import { getUniversities } from "../../api/universitiesApi";
import { searchProjects, type ProjectSearchFilters } from "../../api/searchApi";
import { toAbsoluteUrl } from "../../api/toAbsoluteUrl";
import type { ProjectSummaryDto } from "../../api/projectsApi";
import { getUser, type UserProfile } from "../auth/userApi";

const emptyFilters: ProjectSearchFilters = {
  keyword: "",
  types: [],
  tagIds: [],
  universityId: null,
};

function ProfileSkeleton() {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Skeleton variant="rounded" height={160} />
      <Skeleton variant="rounded" height={150} sx={{ mt: 1 }} />
      <Skeleton variant="rounded" height={300} sx={{ mt: 3 }} />
    </Container>
  );
}

function getRoleLabel(role: UserProfile["role"]): string {
  if (role === "Student") return "Sinh viên";
  if (role === "Company") return "Công ty";
  return "Quản trị viên";
}

function SocialIcon({ kind }: { kind: "github" | "linkedin" }) {
  const path = kind === "github"
    ? "M12 .8a11.2 11.2 0 0 0-3.5 21.8c.6.1.8-.2.8-.6v-2c-3.1.7-3.8-1.3-3.8-1.3-.5-1.3-1.2-1.6-1.2-1.6-1-.7.1-.7.1-.7 1.1.1 1.7 1.1 1.7 1.1 1 .1.8 2.1 3.4 1.6.1-.8.4-1.3.7-1.6-2.5-.3-5.1-1.3-5.1-5.5 0-1.2.4-2.2 1.1-3-.1-.3-.5-1.5.1-3 0 0 .9-.3 3.1 1.1a10.8 10.8 0 0 1 5.7 0c2.2-1.4 3.1-1.1 3.1-1.1.6 1.5.2 2.7.1 3 .7.8 1.1 1.8 1.1 3 0 4.2-2.6 5.2-5.1 5.5.4.4.8 1 .8 2v3c0 .4.2.7.8.6A11.2 11.2 0 0 0 12 .8"
    : "M5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM3 9h4v12H3zm6 0h4v1.7c.6-1.1 1.8-2 3.7-2 3.9 0 4.3 2.5 4.3 5.7V21h-4v-5.8c0-1.4 0-3.2-2-3.2s-2.3 1.5-2.3 3.1V21H9z";
  return <SvgIcon fontSize="small" aria-hidden="true"><path d={path} /></SvgIcon>;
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

function ProjectCard({ project }: { project: ProjectSummaryDto }) {
  const theme = useTheme();
  return (
    <Card
      component={RouterLink}
      to={`/projects/${project.id}`}
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        borderRadius: 2,
        border: 1,
        borderColor: "divider",
        boxShadow: "none",
        overflow: "hidden",
        color: "inherit",
        textDecoration: "none",
        transition: "transform 180ms ease, border-color 150ms ease",
        "&:hover": {
          transform: "translateY(-4px)",
          boxShadow: theme.shadows[6],
          borderColor: alpha(theme.palette.primary.main, 0.3),
        },
        "@media (prefers-reduced-motion: reduce)": {
          transition: "none",
          "&:hover": { transform: "none" },
        },
      }}
    >
      <Box sx={{ position: "relative", height: 180, flexShrink: 0, overflow: "hidden", background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})` }}>
        {project.thumbnailUrl ? (
          <CardMedia component="img" image={project.thumbnailUrl} alt={`Ảnh dự án ${project.title}`} sx={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <Box sx={{ width: "100%", height: "100%", display: "grid", placeItems: "center" }}><ProjectGlyph type={project.type} /></Box>
        )}
        <Chip size="small" label={project.type === "Other" ? "Khác" : project.type} sx={{ position: "absolute", top: 12, left: 12, bgcolor: (currentTheme) => alpha(currentTheme.palette.background.paper, 0.9), fontWeight: 600, backdropFilter: "blur(8px)" }} />
      </Box>
      <CardContent sx={{ p: 2.5, flexGrow: 1 }}>
        <Typography variant="h6" component="h2" sx={{ fontWeight: 600, display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden" }}>{project.title}</Typography>
        <Typography variant="body2" sx={{ mt: 1, color: "text.secondary" }}>
          {new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(new Date(project.createdAt))}
        </Typography>
      </CardContent>
    </Card>
  );
}

export default function PublicProfilePage() {
  const { id } = useParams();
  const theme = useTheme();
  const userQuery = useQuery({
    queryKey: ["public-user-profile", id],
    queryFn: () => {
      if (!id) throw new Error("Thiếu mã người dùng");
      return getUser(id);
    },
    enabled: Boolean(id),
  });
  const universitiesQuery = useQuery({ queryKey: ["universities"], queryFn: getUniversities });
  const profile = userQuery.data;
  const projectsQuery = useQuery({
    queryKey: ["public-user-projects", id],
    queryFn: () => searchProjects(emptyFilters, 1, id),
    enabled: Boolean(id && profile?.role === "Student"),
  });

  if (userQuery.isPending) return <ProfileSkeleton />;
  if (userQuery.isError && isAxiosError(userQuery.error) && userQuery.error.response?.status === 404) {
    return <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}><Alert severity="info" action={<Button component={RouterLink} to="/" color="inherit" size="small">Về bản đồ</Button>}>Không tìm thấy người dùng</Alert></Container>;
  }
  if (userQuery.isError || !profile) {
    return <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}><Alert severity="error" action={<Button color="inherit" size="small" onClick={() => userQuery.refetch()}>Thử lại</Button>}>Không thể tải hồ sơ người dùng.</Alert></Container>;
  }

  const universityName = universitiesQuery.data?.find((university) => university.id === profile.universityId)?.name;
  const socialButtonSx = { transition: "transform 150ms ease", "&:hover": { transform: "translateY(-2px)" }, "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:hover": { transform: "none" } } };
  const projects = projectsQuery.data;

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Stack spacing={3}>
        <Box>
          <Box sx={{ height: 160, position: "relative", overflow: "hidden", borderRadius: "16px 16px 0 0", background: `linear-gradient(120deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})` }}>
            <Box sx={{ position: "absolute", width: 220, height: 220, borderRadius: "50%", bgcolor: alpha(theme.palette.common.white, 0.1), right: "8%", top: -110 }} />
            <Box sx={{ position: "absolute", width: 140, height: 140, borderRadius: "50%", bgcolor: alpha(theme.palette.common.white, 0.08), right: "30%", bottom: -85 }} />
          </Box>
          <Paper variant="outlined" sx={{ px: { xs: 2, md: 4 }, pb: 3, pt: { xs: 0, md: 2 }, borderRadius: "0 0 16px 16px", overflow: "visible" }}>
            <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, alignItems: { xs: "flex-start", md: "center" }, gap: 2.5 }}>
              <Avatar src={toAbsoluteUrl(profile.avatarUrl) ?? undefined} alt={`Ảnh đại diện ${profile.fullName}`} sx={{ width: 112, height: 112, mt: { xs: -7, md: -9 }, flexShrink: 0, border: `4px solid ${theme.palette.background.paper}`, boxShadow: theme.shadows[3], background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`, color: "primary.contrastText", fontSize: 40, fontWeight: 700 }}>{profile.fullName.trim().charAt(0).toUpperCase() || "?"}</Avatar>
              <Box sx={{ minWidth: 0, flex: 1, pt: { xs: 0, md: 1 } }}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ mb: 0.75, alignItems: { xs: "flex-start", sm: "center" } }}>
                  <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>{profile.fullName}</Typography>
                  <Chip size="small" label={getRoleLabel(profile.role)} sx={{ bgcolor: alpha(profile.role === "Student" ? theme.palette.primary.main : theme.palette.secondary.main, 0.12), color: profile.role === "Student" ? "primary.dark" : "secondary.dark", fontWeight: 600 }} />
                </Stack>
                {profile.major && <Typography variant="body2" sx={{ color: "text.secondary" }}>{profile.major}</Typography>}
                {universityName && <Typography variant="body2" sx={{ mt: 0.5, color: "text.secondary" }}>{universityName}</Typography>}
                <Stack direction="row" spacing={0.5} sx={{ mt: 1 }}>
                  {profile.githubUrl && <Button component="a" href={profile.githubUrl} target="_blank" rel="noopener noreferrer" size="small" variant="outlined" startIcon={<SocialIcon kind="github" />} sx={socialButtonSx}>GitHub</Button>}
                  {profile.linkedInUrl && <Button component="a" href={profile.linkedInUrl} target="_blank" rel="noopener noreferrer" size="small" variant="outlined" startIcon={<SocialIcon kind="linkedin" />} sx={socialButtonSx}>LinkedIn</Button>}
                </Stack>
              </Box>
            </Box>
          </Paper>
        </Box>

        {profile.role === "Student" && (
          <Stack spacing={2}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
              <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>Dự án đã thả</Typography>
              {projects && <Chip size="small" label={`${projects.totalItems} dự án`} sx={{ bgcolor: alpha(theme.palette.primary.main, 0.1), color: "primary.main", fontWeight: 600 }} />}
            </Box>
            {projectsQuery.isPending ? (
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" }, gap: 3 }}>{[0, 1, 2].map((item) => <Card key={item}><Skeleton variant="rectangular" height={180} /><CardContent><Skeleton width="65%" height={32} /><Skeleton width="35%" /></CardContent></Card>)}</Box>
            ) : projectsQuery.isError ? (
              <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => projectsQuery.refetch()}>Thử lại</Button>}>Không thể tải danh sách dự án.</Alert>
            ) : projects?.items.length ? (
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" }, gap: 3 }}>{projects.items.map((project) => <ProjectCard key={project.id} project={{ ...project, thumbnailUrl: toAbsoluteUrl(project.thumbnailUrl) }} />)}</Box>
            ) : (
              <Paper variant="outlined" sx={{ py: 6, px: 2, textAlign: "center", borderRadius: 3 }}>
                <Avatar sx={{ width: 56, height: 56, mx: "auto", mb: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.1), color: "primary.main" }}><SvgIcon aria-hidden="true"><path d="M4 4h16v16H4z M7 8h10v2H7zm0 4h10v2H7z" /></SvgIcon></Avatar>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Chưa có dự án nào</Typography>
                <Typography variant="body2" sx={{ mt: 0.5, color: "text.secondary" }}>Các dự án công khai sẽ xuất hiện tại đây.</Typography>
              </Paper>
            )}
          </Stack>
        )}
      </Stack>
    </Container>
  );
}
