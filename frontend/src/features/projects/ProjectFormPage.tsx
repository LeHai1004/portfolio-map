import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Fade,
  FormHelperText,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  SvgIcon,
  TextField,
  Typography,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { Icon as LeafletIcon } from "leaflet";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import {
  createProject,
  deleteProjectImage,
  getProjectById,
  updateProject,
  uploadProjectImage,
  type CreateProjectRequest,
  type ProjectDetailDto,
  type ProjectType,
  type UpdateProjectRequest,
} from "../../api/projectsApi";
import { getTags } from "../../api/tagsApi";
import { toAbsoluteUrl } from "../../api/toAbsoluteUrl";
import { getUniversities } from "../../api/universitiesApi";
import LocationPicker, { type LatLng } from "./LocationPicker";

type SelectedImage = { file: File; previewUrl: string };
type FormErrors = {
  title: string;
  description: string;
  githubUrl: string;
  demoUrl: string;
};

const previewPinIcon = new LeafletIcon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  shadowSize: [41, 41],
});

function PreviewMapUpdater({ position }: { position: LatLng | null }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.setView([position.latitude, position.longitude], 14, { animate: false });
    }
  }, [map, position?.latitude, position?.longitude]);

  return null;
}

function ProjectLivePreview({
  title,
  description,
  type,
  imageUrl,
  tags,
  universityName,
  githubUrl,
  demoUrl,
  position,
  hasConfirmedPosition,
  completionPercent,
  disabled,
  isPending,
  isEditMode,
  onSubmit,
}: {
  title: string;
  description: string;
  type: ProjectType;
  imageUrl: string | null;
  tags: { id: number; name: string }[];
  universityName: string | null | undefined;
  githubUrl: string;
  demoUrl: string;
  position: LatLng | null;
  hasConfirmedPosition: boolean;
  completionPercent: number;
  disabled: boolean;
  isPending: boolean;
  isEditMode: boolean;
  onSubmit: () => void;
}) {
  const theme = useTheme();
  const iconPaths: Record<ProjectType, string> = {
    Web: "M3 4h18v13H3zm2 2v9h14V6zm5 13h4v2h-4z",
    Mobile: "M17 1H7a2 2 0 0 0-2 2v18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2zm-1 19H8V4h8z",
    Game: "M7 7h10a5 5 0 0 1 4.8 6.4l-1 3.2a2 2 0 0 1-3.3.9L15 15H9l-2.5 2.5a2 2 0 0 1-3.3-.9l-1-3.2A5 5 0 0 1 7 7z",
    AI: "M12 2l1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6z",
    Other: "M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z",
  };
  const previewKey = `${title}|${description}|${type}|${imageUrl ?? ""}|${tags.map((tag) => tag.id).join(",")}|${universityName ?? ""}|${githubUrl}|${demoUrl}`;

  return (
    <Stack spacing={1.5}>
      <Paper variant="outlined" sx={{ p: 2, borderRadius: "16px", boxShadow: "none" }}>
        <Stack spacing={1.5}>
          <Box>
            <Typography variant="h6" component="h2">Xem trước</Typography>
            <Typography variant="caption" sx={{ color: "text.secondary" }}>Công ty sẽ thấy dự án của bạn như thế này</Typography>
          </Box>
          <Box sx={{ height: 200, position: "relative", overflow: "hidden", border: 1, borderColor: "divider", borderRadius: 3 }}>
            <MapContainer
              center={position ? [position.latitude, position.longitude] : [16.0544, 108.2022]}
              zoom={position ? 14 : 12}
              dragging={false}
              scrollWheelZoom={false}
              doubleClickZoom={false}
              touchZoom={false}
              boxZoom={false}
              keyboard={false}
              zoomControl={false}
              attributionControl={false}
              style={{ height: "100%", width: "100%", opacity: hasConfirmedPosition ? 1 : 0.35 }}
            >
              <PreviewMapUpdater position={hasConfirmedPosition ? position : null} />
              <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {hasConfirmedPosition && position && <Marker position={[position.latitude, position.longitude]} icon={previewPinIcon} />}
            </MapContainer>
            {!hasConfirmedPosition && <Box sx={{ position: "absolute", inset: 0, zIndex: 500, display: "grid", placeItems: "center", pointerEvents: "none" }}><Typography variant="body2" sx={{ px: 1.5, py: 0.75, borderRadius: 2, bgcolor: (t) => alpha(t.palette.background.paper, 0.9), color: "text.secondary", fontWeight: 600 }}>Chưa chọn vị trí</Typography></Box>}
          </Box>

          <Fade in timeout={180} key={previewKey}>
            <Paper variant="outlined" sx={{ overflow: "hidden", borderRadius: 3, boxShadow: "none" }}>
              <Box sx={{ height: 132, display: "grid", placeItems: "center", overflow: "hidden", background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})` }}>
                {imageUrl ? <Box component="img" src={imageUrl} alt="Ảnh xem trước dự án" sx={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <SvgIcon sx={{ fontSize: 52, color: "common.white" }}><path d={iconPaths[type]} /></SvgIcon>}
              </Box>
              <Stack spacing={1} sx={{ p: 2 }}>
                <Chip size="small" label={type === "Other" ? "Khác" : type} sx={{ alignSelf: "flex-start", bgcolor: (t) => alpha(t.palette.primary.main, 0.1), color: "primary.main", fontWeight: 600 }} />
                <Typography variant="h6" sx={{ fontWeight: 700, color: title.trim() ? "text.primary" : "text.disabled", overflowWrap: "anywhere" }}>{title.trim() || "Tên dự án của bạn"}</Typography>
                <Typography variant="body2" sx={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden", minHeight: "3.1em", color: description.trim() ? "text.secondary" : "text.disabled" }}>{description.trim() || "Mô tả ngắn về dự án sẽ hiển thị tại đây."}</Typography>
                {(tags.length > 0 || universityName || githubUrl.trim() || demoUrl.trim()) && <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 0.75 }}>
                  {tags.slice(0, 3).map((tag) => <Chip key={tag.id} size="small" label={tag.name} variant="outlined" />)}
                  {tags.length > 3 && <Chip size="small" label={`+${tags.length - 3}`} />}
                  {universityName && <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", color: "text.secondary", maxWidth: "100%" }}><SvgIcon sx={{ fontSize: 16 }}><path d="M12 3 1 9l11 6 9-4.91V17h2V9L12 3zm-7 9.09V17l7 4 7-4v-4.91l-7 3.82z" /></SvgIcon><Typography variant="caption" noWrap>{universityName}</Typography></Stack>}
                  {githubUrl.trim() && <SvgIcon aria-label="GitHub" sx={{ fontSize: 18, color: "text.secondary" }}><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.1c-3.14.68-3.8-1.34-3.8-1.34-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 .1.7 2.19 3.22 1.77.1-.72.39-1.21.7-1.49-2.5-.28-5.13-1.25-5.13-5.56 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.08 1.15a10.7 10.7 0 0 1 5.61 0c2.13-1.45 3.08-1.15 3.08-1.15.61 1.55.23 2.7.11 2.98.72.79 1.16 1.79 1.16 3.02 0 4.32-2.63 5.28-5.14 5.56.4.35.75 1.03.75 2.08v3.08c0 .3.2.65.78.54A11.2 11.2 0 0 0 12 .8z" /></SvgIcon>}
                  {demoUrl.trim() && <SvgIcon aria-label="Demo" sx={{ fontSize: 18, color: "text.secondary" }}><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM4.06 13h3.02c.16 2.1.82 4.13 1.9 5.95A8.03 8.03 0 0 1 4.06 13zm3.02-2H4.06a8.03 8.03 0 0 1 4.92-5.95A13.9 13.9 0 0 0 7.08 11zM12 19c-1.32-1.8-2.13-3.84-2.34-6h4.68c-.21 2.16-1.02 4.2-2.34 6zm-2.34-8c.21-2.16 1.02-4.2 2.34-6 1.32 1.8 2.13 3.84 2.34 6zm5.36 7.95A13.9 13.9 0 0 0 16.92 13h3.02a8.03 8.03 0 0 1-4.92 5.95zM16.92 11a13.9 13.9 0 0 0-1.9-5.95A8.03 8.03 0 0 1 19.94 11z" /></SvgIcon>}
                </Stack>}
              </Stack>
            </Paper>
          </Fade>
        </Stack>
      </Paper>

      <Box sx={{ px: 0.5 }}>
        <Stack direction="row" sx={{ mb: 0.75, justifyContent: "space-between" }}><Typography variant="caption" sx={{ color: "text.secondary" }}>Hoàn thiện</Typography><Typography variant="caption" sx={{ fontWeight: 700 }}>{completionPercent}%</Typography></Stack>
        <LinearProgress variant="determinate" value={completionPercent} sx={{ height: 5, borderRadius: 5, bgcolor: (t) => alpha(t.palette.primary.main, 0.12), "& .MuiLinearProgress-bar": { borderRadius: 5 } }} />
      </Box>

      <Button fullWidth variant="contained" onClick={onSubmit} disabled={disabled} startIcon={<SvgIcon><path d="M16 9V4l1-1V2H7v1l1 1v5l-2 2v2h5v9h2v-9h5v-2z" /></SvgIcon>} sx={{ height: 48, "&.Mui-disabled": { color: "common.white", bgcolor: alpha(theme.palette.primary.main, 0.28) } }}>
        {isPending ? "Đang lưu..." : isEditMode ? "Lưu thay đổi" : "Thả ghim"}
      </Button>
    </Stack>
  );
}


function getTitleError(value: string) {
  if (!value.trim()) return "Vui lòng nhập tên dự án.";
  if (value.length > 200) return "Tên dự án tối đa 200 ký tự.";
  return "";
}

function getUrlError(value: string, label: string) {
  if (value && !/^https?:\/\//.test(value)) {
    return `${label} phải bắt đầu bằng http:// hoặc https://.`;
  }
  return "";
}

export default function ProjectFormPage() {
  const { id } = useParams();
  const isEditMode = id !== undefined;
  const projectId = Number(id);
  const hasValidProjectId =
    isEditMode &&
    /^\d+$/.test(id) &&
    Number.isSafeInteger(projectId) &&
    projectId > 0;
  const projectQuery = useQuery({
    queryKey: ["project-detail", projectId],
    queryFn: () => getProjectById(projectId),
    enabled: hasValidProjectId,
  });

  if (isEditMode && !hasValidProjectId) {
    return (
      <Box sx={{ maxWidth: 700, mx: "auto", p: 3 }}>
        <Alert severity="error">Mã dự án không hợp lệ.</Alert>
      </Box>
    );
  }

  if (isEditMode && projectQuery.isPending) {
    return (
      <Box
        sx={{
          minHeight: 240,
          display: "grid",
          placeItems: "center",
          p: 3,
        }}
      >
        <CircularProgress aria-label="Đang tải dự án" />
      </Box>
    );
  }

  if (isEditMode && projectQuery.isError) {
    return (
      <Box sx={{ maxWidth: 700, mx: "auto", p: 3 }}>
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => projectQuery.refetch()}
            >
              Thử lại
            </Button>
          }
        >
          Không thể tải dự án để chỉnh sửa.
        </Alert>
      </Box>
    );
  }

  if (isEditMode && !projectQuery.data) {
    return (
      <Box sx={{ maxWidth: 700, mx: "auto", p: 3 }}>
        <Alert severity="info">Không tìm thấy dự án.</Alert>
      </Box>
    );
  }

  return (
    <ProjectEditorForm
      key={projectQuery.data?.id ?? "new-project"}
      project={projectQuery.data ?? undefined}
    />
  );
}

function ProjectEditorForm({ project }: { project?: ProjectDetailDto }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEditMode = project !== undefined;
  const [title, setTitle] = useState(project?.title ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [type, setType] = useState<ProjectType>(project?.type ?? "Web");
  const [githubUrl, setGithubUrl] = useState(project?.githubUrl ?? "");
  const [demoUrl, setDemoUrl] = useState(project?.demoUrl ?? "");
  const [addressText, setAddressText] = useState(project?.addressText ?? "");
  const [universityId, setUniversityId] = useState<number | undefined>(
    project?.universityId ?? undefined,
  );
  const [tagIds, setTagIds] = useState<number[]>(
    project?.tags.map((tag) => tag.id) ?? [],
  );
  const [position, setPosition] = useState<LatLng | null>(
    project
      ? { latitude: project.latitude, longitude: project.longitude }
      : null,
  );
  const [hasConfirmedPosition, setHasConfirmedPosition] = useState(Boolean(project));
  const [positionError, setPositionError] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [formErrors, setFormErrors] = useState<FormErrors>({
    title: "",
    description: "",
    githubUrl: "",
    demoUrl: "",
  });
  const [existingImages, setExistingImages] = useState(project?.images ?? []);
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const selectedImagesRef = useRef<SelectedImage[]>([]);
  const [imageError, setImageError] = useState("");
  const tagsQuery = useQuery({ queryKey: ["tags"], queryFn: getTags });
  const universitiesQuery = useQuery({
    queryKey: ["universities"],
    queryFn: getUniversities,
  });

  const replaceSelectedImages = (images: SelectedImage[]) => {
    selectedImagesRef.current = images;
    setSelectedImages(images);
  };

  useEffect(
    () => () => {
      selectedImagesRef.current.forEach((image) =>
        URL.revokeObjectURL(image.previewUrl),
      );
    },
    [],
  );

  const uploadSelectedImages = async (projectId: number) => {
    for (const image of selectedImages) {
      await uploadProjectImage(projectId, image.file);
    }
  };

  const createMutation = useMutation({
    mutationFn: async (data: CreateProjectRequest) => {
      const createdProject = await createProject(data);
      await uploadSelectedImages(createdProject.id);
      return createdProject;
    },
    onSuccess: async (createdProject) => {
      await queryClient.invalidateQueries({ queryKey: ["projects", "mine"] });
      navigate(`/projects/${createdProject.id}`);
    },
  });
  const updateMutation = useMutation({
    mutationFn: async (data: UpdateProjectRequest) => {
      if (!project) {
        throw new Error("Không tìm thấy dự án cần cập nhật.");
      }
      const updatedProject = await updateProject(project.id, data);
      await uploadSelectedImages(updatedProject.id);
      return updatedProject;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects", "mine"] });
      await queryClient.invalidateQueries({
        queryKey: ["project-detail", project?.id],
      });
      navigate("/my-projects", { state: { projectUpdated: true } });
    },
  });
  const deleteImageMutation = useMutation({
    mutationFn: (imageId: number) => {
      if (!project) {
        throw new Error("Không tìm thấy dự án cần xóa ảnh.");
      }
      return deleteProjectImage(project.id, imageId);
    },
    onSuccess: (_data, imageId) => {
      setExistingImages((images) =>
        images.filter((image) => image.id !== imageId),
      );
      setImageError("");
    },
    onError: () => {
      setImageError("Không thể xóa ảnh. Vui lòng thử lại.");
    },
  });
  const isPending =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteImageMutation.isPending;

  const handleImageSelection = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (files.length === 0) return;

    const isValidFile = files.every(
      (file) =>
        ["image/jpeg", "image/png", "image/webp"].includes(file.type) &&
        file.size <= 5 * 1024 * 1024,
    );
    if (!isValidFile) {
      setImageError("Ảnh phải là JPEG, PNG hoặc WebP và không quá 5 MB.");
      return;
    }

    if (existingImages.length + selectedImages.length + files.length > 5) {
      setImageError("Mỗi dự án được chọn tối đa 5 ảnh.");
      return;
    }

    const newImages = files.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    replaceSelectedImages([...selectedImages, ...newImages]);
    setImageError("");
  };

  const removeSelectedImage = (previewUrl: string) => {
    URL.revokeObjectURL(previewUrl);
    replaceSelectedImages(
      selectedImagesRef.current.filter(
        (image) => image.previewUrl !== previewUrl,
      ),
    );
    setImageError("");
  };

  const handleUseCurrentLocation = () => {
    setPositionError("");
    if (!navigator.geolocation) {
      setPositionError("Trình duyệt không hỗ trợ lấy vị trí.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosition({
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
        setHasConfirmedPosition(true);
        setIsLocating(false);
      },
      () => {
        setPositionError("Không thể lấy vị trí. Hãy kiểm tra quyền truy cập.");
        setIsLocating(false);
      },
    );
  };

  const validateForm = () => {
    const errors: FormErrors = {
      title: getTitleError(title),
      description:
        description.length > 5000 ? "Mô tả tối đa 5000 ký tự." : "",
      githubUrl: getUrlError(githubUrl, "Link GitHub"),
      demoUrl: getUrlError(demoUrl, "Link demo"),
    };
    setFormErrors(errors);
    return !Object.values(errors).some(Boolean);
  };

  const handleSubmit = () => {
    if (!validateForm() || !position) return;

    const data: CreateProjectRequest = {
      title,
      description,
      type,
      latitude: position.latitude,
      longitude: position.longitude,
      addressText: addressText || undefined,
      universityId,
      githubUrl: githubUrl || undefined,
      demoUrl: demoUrl || undefined,
      tagIds,
    };

    if (project) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const theme = useTheme();
  const imageCount = existingImages.length + selectedImages.length;
  const previewImageUrl = toAbsoluteUrl(
    selectedImages[0]?.previewUrl ?? existingImages[0]?.imageUrl ?? null,
  );
  const selectedTags = (tagsQuery.data ?? project?.tags ?? []).filter((tag) =>
    tagIds.includes(tag.id),
  );
  const selectedUniversity =
    (universitiesQuery.data ?? []).find((university) => university.id === universityId)?.name ??
    (universityId === project?.universityId ? project?.universityName : null);
  const completionItems = [
    Boolean(title.trim()),
    Boolean(description.trim()),
    Boolean(type),
    tagIds.length > 0,
    imageCount > 0,
    hasConfirmedPosition,
    Boolean(githubUrl.trim() || demoUrl.trim()),
  ];
  const completionPercent = Math.round(
    (completionItems.filter(Boolean).length / completionItems.length) * 100,
  );

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, mb: 4 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, minWidth: 0 }}>
          <Box sx={{ width: 48, height: 48, flexShrink: 0, borderRadius: 3, display: "grid", placeItems: "center", color: "primary.contrastText", background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})` }}>
            <SvgIcon><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z" /></SvgIcon>
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>{isEditMode ? "Sửa dự án" : "Thả ghim dự án"}</Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>Giới thiệu dự án của bạn để công ty tìm thấy trên bản đồ.</Typography>
          </Box>
        </Box>
        <Button variant="text" onClick={() => navigate(-1)} sx={{ flexShrink: 0 }}>Hủy</Button>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 2fr) minmax(280px, 1fr)" }, gap: 3, alignItems: "start" }}>
        <Stack spacing={3}>

      <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 3 }, display: "grid", gap: 2, borderRadius: "16px", boxShadow: "none" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <Box sx={{ width: 40, height: 40, borderRadius: "10px", display: "grid", placeItems: "center", bgcolor: (t) => alpha(t.palette.primary.main, 0.1), color: "primary.main" }}><SvgIcon fontSize="small"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2zm0-8h-2V7h2z" /></SvgIcon></Box>
        <Box><Typography variant="h6" component="h2">Thông tin cơ bản</Typography><Typography variant="body2" sx={{ color: "text.secondary" }}>Tên gọi và thông tin giới thiệu dự án.</Typography></Box>
      </Box>
      <Divider sx={{ my: 0.5 }} />
      <TextField
        label="Tên dự án"
        required
        value={title}
        error={Boolean(formErrors.title)}
        helperText={formErrors.title}
        slotProps={{ htmlInput: { maxLength: 200 } }}
        onBlur={() =>
          setFormErrors((errors) => ({
            ...errors,
            title: getTitleError(title),
          }))
        }
        onChange={(event) => {
          const value = event.target.value;
          setTitle(value);
          setFormErrors((errors) => ({
            ...errors,
            title: getTitleError(value),
          }));
        }}
      />
      <TextField
        label="Mô tả"
        multiline
        minRows={3}
        value={description}
        error={Boolean(formErrors.description)}
        helperText={formErrors.description}
        slotProps={{ htmlInput: { maxLength: 5000 } }}
        onChange={(event) => {
          const value = event.target.value;
          setDescription(value);
          setFormErrors((errors) => ({
            ...errors,
            description:
              value.length > 5000 ? "Mô tả tối đa 5000 ký tự." : "",
          }));
        }}
      />
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
        <TextField select label="Loại dự án" value={type} onChange={(event) => setType(event.target.value as ProjectType)}>
          {["Web", "Mobile", "Game", "AI", "Other"].map((projectType) => <MenuItem key={projectType} value={projectType}>{projectType}</MenuItem>)}
        </TextField>
        <TextField select label="Trường đại học" value={universityId ?? ""} onChange={(event) => { const value = event.target.value; setUniversityId(value === "" ? undefined : Number(value)); }}>
          <MenuItem value="">Không chọn</MenuItem>
          {(universitiesQuery.data ?? []).map((university) => <MenuItem key={university.id} value={university.id}>{university.name}</MenuItem>)}
        </TextField>
      </Box>
      {universitiesQuery.isError && <FormHelperText error>Không thể tải danh sách trường đại học.</FormHelperText>}
      <Autocomplete
        multiple
        options={tagsQuery.data ?? []}
        value={(tagsQuery.data ?? []).filter((tag) => tagIds.includes(tag.id))}
        getOptionLabel={(tag) => tag.name}
        loading={tagsQuery.isPending}
        onChange={(_, tags) => setTagIds(tags.map((tag) => tag.id))}
        renderInput={(params) => (
          <TextField {...params} label="Thẻ kỹ năng" />
        )}
      />
      {tagsQuery.isError && (
        <FormHelperText error>Không thể tải danh sách thẻ kỹ năng.</FormHelperText>
      )}
      <TextField
        label="Địa chỉ (chữ)"
        value={addressText}
        slotProps={{ htmlInput: { maxLength: 300 } }}
        helperText={`${addressText.length}/300`}
        onChange={(event) => setAddressText(event.target.value)}
      />
      </Paper>

      <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 3 }, display: "grid", gap: 2, borderRadius: "16px", boxShadow: "none" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <Box sx={{ width: 40, height: 40, borderRadius: "10px", display: "grid", placeItems: "center", bgcolor: (t) => alpha(t.palette.primary.main, 0.1), color: "primary.main" }}><SvgIcon fontSize="small"><path d="M3.9 12a5 5 0 0 1 5-5h4v2h-4a3 3 0 0 0 0 6h4v2h-4a5 5 0 0 1-5-5zm5 1h6v-2h-6zm6.2-6h-4V5h4a5 5 0 0 1 0 10h-4v-2h4a3 3 0 0 0 0-6z" /></SvgIcon></Box>
        <Box><Typography variant="h6" component="h2">Liên kết</Typography><Typography variant="body2" sx={{ color: "text.secondary" }}>Đính kèm mã nguồn và bản demo.</Typography></Box>
      </Box>
      <Divider sx={{ my: 0.5 }} />
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
      <TextField
        label="Link GitHub"
        value={githubUrl}
        error={Boolean(formErrors.githubUrl)}
        helperText={formErrors.githubUrl}
        onChange={(event) => {
          const value = event.target.value;
          setGithubUrl(value);
          setFormErrors((errors) => ({
            ...errors,
            githubUrl: getUrlError(value, "Link GitHub"),
          }));
        }}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SvgIcon fontSize="small"><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.1c-3.14.68-3.8-1.34-3.8-1.34-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 .1.7 2.19 3.22 1.77.1-.72.39-1.21.7-1.49-2.5-.28-5.13-1.25-5.13-5.56 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.08 1.15a10.7 10.7 0 0 1 5.61 0c2.13-1.45 3.08-1.15 3.08-1.15.61 1.55.23 2.7.11 2.98.72.79 1.16 1.79 1.16 3.02 0 4.32-2.63 5.28-5.14 5.56.4.35.75 1.03.75 2.08v3.08c0 .3.2.65.78.54A11.2 11.2 0 0 0 12 .8z" /></SvgIcon></InputAdornment> } }}
      />
      <TextField
        label="Link demo"
        value={demoUrl}
        error={Boolean(formErrors.demoUrl)}
        helperText={formErrors.demoUrl}
        onChange={(event) => {
          const value = event.target.value;
          setDemoUrl(value);
          setFormErrors((errors) => ({
            ...errors,
            demoUrl: getUrlError(value, "Link demo"),
          }));
        }}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SvgIcon fontSize="small"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM4.06 13h3.02c.16 2.1.82 4.13 1.9 5.95A8.03 8.03 0 0 1 4.06 13zm3.02-2H4.06a8.03 8.03 0 0 1 4.92-5.95A13.9 13.9 0 0 0 7.08 11zM12 19c-1.32-1.8-2.13-3.84-2.34-6h4.68c-.21 2.16-1.02 4.2-2.34 6zm-2.34-8c.21-2.16 1.02-4.2 2.34-6 1.32 1.8 2.13 3.84 2.34 6zm5.36 7.95A13.9 13.9 0 0 0 16.92 13h3.02a8.03 8.03 0 0 1-4.92 5.95zM16.92 11a13.9 13.9 0 0 0-1.9-5.95A8.03 8.03 0 0 1 19.94 11z" /></SvgIcon></InputAdornment> } }}
      />
      </Box>
      </Paper>

      <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 3 }, display: "grid", gap: 2, borderRadius: "16px", boxShadow: "none" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <Box sx={{ width: 40, height: 40, borderRadius: "10px", display: "grid", placeItems: "center", bgcolor: (t) => alpha(t.palette.primary.main, 0.1), color: "primary.main" }}><SvgIcon fontSize="small"><path d="M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5zM8 8a2 2 0 1 1 0 4 2 2 0 0 1 0-4z" /></SvgIcon></Box>
        <Box><Typography variant="h6" component="h2">Ảnh</Typography><Typography variant="body2" sx={{ color: "text.secondary" }}>Thêm hình ảnh giúp dự án nổi bật hơn.</Typography></Box>
      </Box>
      <Divider sx={{ my: 0.5 }} />
      <Box component="label" sx={(t) => ({ minHeight: 160, p: 3, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", border: `2px dashed ${alpha(t.palette.primary.main, 0.4)}`, borderRadius: 3, cursor: isPending ? "default" : "pointer", transition: "background-color 150ms ease, border-color 150ms ease", "&:hover": { bgcolor: alpha(t.palette.primary.main, 0.04), borderColor: "primary.main" }, ...(isPending ? { pointerEvents: "none", opacity: 0.6 } : {}) })}>
        <input
          hidden
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={handleImageSelection}
        />
        <SvgIcon sx={{ fontSize: 40, color: "primary.main", mb: 1 }}><path d="M19 9h-4V3H9v6H5l7 7zm-14 9v2h14v-2z" /></SvgIcon>
        <Typography sx={{ fontWeight: 600 }}>Bấm để chọn ảnh</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>JPEG, PNG, WebP · tối đa 5 ảnh · 5 MB/ảnh</Typography>
      </Box>
      {imageError && <FormHelperText error>{imageError}</FormHelperText>}
      {existingImages.length > 0 && (
        <Box sx={{ display: "grid", gap: 1 }}>
          <Typography variant="body2">Ảnh hiện có</Typography>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, 96px)",
              gap: 1.5,
            }}
          >
            {existingImages.map((image) => (
              <Box key={image.id} sx={{ width: 96, height: 96, position: "relative" }}>
                <Box
                  component="img"
                  src={image.imageUrl}
                  alt="Ảnh dự án hiện có"
                  sx={{
                    width: 96,
                    height: 96,
                    objectFit: "cover",
                    borderRadius: 2,
                  }}
                />
                <Button
                  color="error"
                  size="small"
                  disabled={isPending}
                  onClick={() => deleteImageMutation.mutate(image.id)}
                  sx={{ position: "absolute", top: 3, right: 3, minWidth: 0, px: 0.75, py: 0, bgcolor: "background.paper" }}
                >
                  ×
                </Button>
              </Box>
            ))}
          </Box>
        </Box>
      )}
      {selectedImages.length > 0 && (
        <Box
          sx={{
            display: "grid",
              gridTemplateColumns: "repeat(auto-fill, 96px)",
              gap: 1.5,
          }}
        >
          {selectedImages.map((image) => (
            <Box key={image.previewUrl} sx={{ width: 96, height: 96, position: "relative" }}>
              <Box
                component="img"
                src={image.previewUrl}
                alt={`Ảnh xem trước ${image.file.name}`}
                sx={{
                  width: 96,
                  height: 96,
                  objectFit: "cover",
                  borderRadius: 2,
                }}
              />
              <Button
                color="error"
                size="small"
                disabled={isPending}
                onClick={() => removeSelectedImage(image.previewUrl)}
                sx={{ position: "absolute", top: 3, right: 3, minWidth: 0, px: 0.75, py: 0, bgcolor: "background.paper" }}
              >
                ×
              </Button>
            </Box>
          ))}
        </Box>
      )}
      </Paper>

      <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 3 }, display: "grid", gap: 2, borderRadius: "16px", boxShadow: "none" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <Box sx={{ width: 40, height: 40, borderRadius: "10px", display: "grid", placeItems: "center", bgcolor: (t) => alpha(t.palette.primary.main, 0.1), color: "primary.main" }}><SvgIcon fontSize="small"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z" /></SvgIcon></Box>
        <Box><Typography variant="h6" component="h2">Vị trí</Typography><Typography variant="body2" sx={{ color: "text.secondary" }}>Chọn điểm hiển thị của dự án trên bản đồ.</Typography></Box>
      </Box>
      <Divider sx={{ my: 0.5 }} />
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { xs: "stretch", sm: "center" }, justifyContent: "space-between" }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>Bấm lên bản đồ để chọn vị trí</Typography>
        <Button variant="outlined" size="small" onClick={handleUseCurrentLocation} disabled={isLocating || isPending} startIcon={<SvgIcon fontSize="small"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm8.94 3A9 9 0 0 0 13 3.06V1h-2v2.06A9 9 0 0 0 3.06 11H1v2h2.06A9 9 0 0 0 11 20.94V23h2v-2.06A9 9 0 0 0 20.94 13H23v-2z" /></SvgIcon>}>{isLocating ? "Đang lấy vị trí..." : "Dùng vị trí hiện tại"}</Button>
      </Stack>
      <FormHelperText>
        Vị trí này chỉ dùng cho dự án, không theo dõi bạn.
      </FormHelperText>
      {positionError && <Alert severity="error">{positionError}</Alert>}
      <Box sx={{ overflow: "hidden", border: 1, borderColor: "divider", borderRadius: 3 }}>
        <LocationPicker
          value={position}
          onChange={(value) => {
            setPosition(value);
            setHasConfirmedPosition(true);
            setPositionError("");
          }}
        />
      </Box>
      {position && (
        <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
        <SvgIcon sx={{ fontSize: 18, color: "success.main" }}><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.58L19 8z" /></SvgIcon>
        <Typography variant="caption" sx={{ color: "success.main" }}>
          Đã chọn vị trí · {position.latitude.toFixed(5)},{" "}
          {position.longitude.toFixed(5)}
        </Typography>
        </Stack>
      )}
      </Paper>

      {createMutation.isError && (
        <Alert severity="error">
          {createMutation.error instanceof Error
            ? createMutation.error.message
            : "Không thể tạo dự án hoặc tải ảnh. Vui lòng thử lại."}
        </Alert>
      )}
      {updateMutation.isError && (
        <Alert severity="error">
          {updateMutation.error instanceof Error
            ? updateMutation.error.message
            : "Không thể cập nhật dự án. Vui lòng thử lại."}
        </Alert>
      )}
        </Stack>

        <Box sx={{ position: { xs: "static", lg: "sticky" }, top: 88 }}>
          <ProjectLivePreview
            title={title}
            description={description}
            type={type}
            imageUrl={previewImageUrl}
            tags={selectedTags}
            universityName={selectedUniversity}
            githubUrl={githubUrl}
            demoUrl={demoUrl}
            position={position}
            hasConfirmedPosition={hasConfirmedPosition}
            completionPercent={completionPercent}
            disabled={!position || isPending}
            isPending={isPending}
            isEditMode={isEditMode}
            onSubmit={handleSubmit}
          />
        </Box>
      </Box>
    </Container>
  );
}
