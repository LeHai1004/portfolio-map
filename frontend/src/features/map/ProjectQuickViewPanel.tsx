import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Drawer,
  IconButton,
  Link,
  Skeleton,
  Stack,
  SvgIcon,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useQuery } from "@tanstack/react-query";
import { Link as RouterLink } from "react-router-dom";
import { getProjectById, type ProjectType } from "../../api/projectsApi";
import type { MapPin } from "../../api/mapApi";

function CloseIcon() {
  return (
    <SvgIcon aria-hidden="true">
      <path d="m19 6.4-1.4-1.4L12 10.6 6.4 5 5 6.4l5.6 5.6L5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4Z" />
    </SvgIcon>
  );
}

function ProjectTypeIcon({ type }: { type: ProjectType }) {
  const paths: Record<ProjectType, string> = {
    Web: "M4 5h16v11H4V5Zm-2 13h20v2H2v-2Zm8-11v7h2V7h-2Z",
    Mobile: "M7 2h10v20H7V2Zm2 3v12h6V5H9Zm2 14v1h2v-1h-2Z",
    Game: "M7 8h10a5 5 0 0 1 4.8 6.4l-1 3.2a2 2 0 0 1-3.2 1l-3.1-2.3h-5l-3.1 2.3a2 2 0 0 1-3.2-1l-1-3.2A5 5 0 0 1 7 8Zm0 3v2H5v2h2v2h2v-2h2v-2H9v-2H7Zm9 1a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm2 2a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z",
    AI: "M12 2 14 8l6 2-6 2-2 6-2-6-6-2 6-2 2-6Zm7 12 1.2 3.3L23 18.5l-2.8 1.2L19 23l-1.2-3.3L15 18.5l2.8-1.2L19 14Z",
    Other: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-2h2v2Zm0-4h-2c0-3 3-2.8 3-5a2 2 0 0 0-4 0H8a4 4 0 0 1 8 0c0 3-3 3.3-3 5Z",
  };
  return <SvgIcon aria-hidden="true" sx={{ fontSize: 18 }}><path d={paths[type]} /></SvgIcon>;
}

function ExternalLinkIcon({ kind }: { kind: "github" | "demo" }) {
  return (
    <SvgIcon aria-hidden="true">
      {kind === "github" ? (
        <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.18-3.37-1.18-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.64-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02A9.6 9.6 0 0 1 12 6.99c.85 0 1.7.11 2.5.34 1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85v2.58c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
      ) : (
        <path d="M14 3h7v7h-2V6.41l-9.29 9.3-1.42-1.42 9.3-9.29H14V3ZM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
      )}
    </SvgIcon>
  );
}

function formatPostedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function ProjectDetailsSkeleton() {
  return (
    <Stack spacing={2} aria-label="Đang tải chi tiết dự án" role="status">
      <Skeleton variant="rounded" height={190} />
      <Skeleton width="45%" />
      <Skeleton width="85%" height={36} />
      <Skeleton width="100%" />
      <Skeleton width="75%" />
      <Skeleton variant="rounded" height={56} />
      <Skeleton width="60%" />
    </Stack>
  );
}

export default function ProjectQuickViewPanel({
  pin,
  onClose,
  disableTransition,
}: {
  pin: MapPin | null;
  onClose: () => void;
  disableTransition: boolean;
}) {
  const theme = useTheme();
  const prefersReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const open = pin !== null;
  const transitionDuration = disableTransition || prefersReducedMotion ? 0 : 250;
  const projectQuery = useQuery({
    queryKey: ["project-detail", pin?.id],
    queryFn: () => getProjectById(pin!.id),
    enabled: pin !== null,
  });
  const project = projectQuery.data;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      transitionDuration={transitionDuration}
      slotProps={{
        paper: {
          sx: {
            width: { xs: "100%", sm: 400 },
            maxWidth: "100vw",
            display: "flex",
            flexDirection: "column",
            bgcolor: "background.paper",
            boxShadow: theme.shadows[12],
          },
        },
      }}
    >
      {pin && (
        <>
          <Box sx={{ display: "flex", justifyContent: "flex-end", px: 2, pt: 1 }}>
            <IconButton aria-label="Đóng xem nhanh" onClick={onClose}>
              <CloseIcon />
            </IconButton>
          </Box>

          <Box sx={{ flex: 1, overflowY: "auto", px: 3, pb: 3 }}>
            {projectQuery.isPending ? (
              <ProjectDetailsSkeleton />
            ) : projectQuery.isError || !project ? (
              <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => void projectQuery.refetch()}>Thử lại</Button>}>
                Không tải được chi tiết dự án.
              </Alert>
            ) : (
              <Stack spacing={2.25}>
                <Box
                  sx={{
                    display: "grid",
                    placeItems: "center",
                    overflow: "hidden",
                    aspectRatio: "16 / 10",
                    borderRadius: 3,
                    background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.2)}, ${alpha(theme.palette.secondary.main, 0.3)})`,
                  }}
                >
                  {project.thumbnailUrl ? (
                    <Box component="img" src={project.thumbnailUrl} alt={`Ảnh dự án ${project.title}`} sx={{ gridArea: "1 / 1", width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    <Stack sx={{ gridArea: "1 / 1", alignItems: "center", color: "primary.main" }} spacing={1}>
                      <ProjectTypeIcon type={project.type} />
                      <Typography variant="body2">Chưa có ảnh dự án</Typography>
                    </Stack>
                  )}
                </Box>

                <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: 0.75 }}>
                  <Chip size="small" icon={<ProjectTypeIcon type={project.type} />} label={project.type} color="primary" />
                  {project.tags.map((tag) => <Chip key={tag.id} size="small" label={tag.name} variant="outlined" />)}
                </Stack>

                <Box>
                  <Typography variant="h5" component="h2" sx={{ fontWeight: 750, lineHeight: 1.25 }}>
                    {project.title}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 1, display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 3, overflow: "hidden", overflowWrap: "anywhere" }}
                  >
                    {project.description?.trim() || "Chưa có mô tả cho dự án này."}
                  </Typography>
                </Box>

                <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", p: 1.5, borderRadius: 2, bgcolor: "action.hover" }}>
                  <Avatar src={project.owner.avatarUrl ?? undefined} alt={project.owner.fullName} sx={{ bgcolor: "primary.main" }}>
                    {project.owner.fullName.slice(0, 1)}
                  </Avatar>
                  <Stack spacing={0.25} sx={{ alignItems: "flex-start", minWidth: 0 }}>
                    <Link component={RouterLink} to={`/users/${project.owner.id}`} onClick={onClose} underline="hover" color="text.primary" sx={{ display: "block", fontWeight: 600 }}>
                      {project.owner.fullName}
                    </Link>
                    <Typography variant="caption" component="div" color="text.secondary" noWrap>
                      {project.universityName || "Chưa cập nhật trường"}
                    </Typography>
                  </Stack>
                </Stack>

                <Stack spacing={0.75}>
                  <Typography variant="body2" color="text.secondary">
                    <Box component="span" sx={{ color: "text.primary", fontWeight: 600 }}>Địa chỉ: </Box>
                    {project.addressText || "Chưa cập nhật"}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <Box component="span" sx={{ color: "text.primary", fontWeight: 600 }}>Ngày đăng: </Box>
                    {formatPostedAt(project.createdAt) || "—"}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {project.viewCount.toLocaleString("vi-VN")} lượt xem
                  </Typography>
                </Stack>

                {(project.githubUrl || project.demoUrl) && (
                  <Stack direction="row" spacing={1}>
                    {project.githubUrl && (
                      <Tooltip title="Mở GitHub">
                        <IconButton component="a" href={project.githubUrl} target="_blank" rel="noopener noreferrer" aria-label="Mở GitHub dự án" color="primary">
                          <ExternalLinkIcon kind="github" />
                        </IconButton>
                      </Tooltip>
                    )}
                    {project.demoUrl && (
                      <Tooltip title="Mở bản demo">
                        <IconButton component="a" href={project.demoUrl} target="_blank" rel="noopener noreferrer" aria-label="Mở demo dự án" color="secondary">
                          <ExternalLinkIcon kind="demo" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Stack>
                )}
              </Stack>
            )}
          </Box>

          <Box sx={{ p: 2, pt: 1.5, borderTop: 1, borderColor: "divider", bgcolor: "background.paper" }}>
            <Button
              component={RouterLink}
              to={`/projects/${pin.id}`}
              variant="contained"
              color="primary"
              onClick={onClose}
              fullWidth
            >
              Xem chi tiết
            </Button>
          </Box>
        </>
      )}
    </Drawer>
  );
}
