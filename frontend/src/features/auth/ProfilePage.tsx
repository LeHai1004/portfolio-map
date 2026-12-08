import { useEffect, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  IconButton,
  InputAdornment,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  SvgIcon,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  type SvgIconProps,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, type RegisterOptions } from "react-hook-form";
import { getCompanyById, updateCompanyProfile, type UpdateCompanyProfileRequest } from "../../api/companiesApi";
import { useAuth } from "./authContextStore";
import { getAuthApiError } from "./authApi";
import {
  changePassword,
  getUser,
  updateMe,
  uploadAvatar,
  type ChangePasswordRequest,
  type UpdateMeRequest,
  type UserProfile,
} from "./userApi";

type ProfileFormValues = {
  fullName: string;
  universityId: string;
  major: string;
  githubUrl: string;
  linkedInUrl: string;
};

type ProfileField = keyof ProfileFormValues;

const profileFields: Record<string, ProfileField> = {
  fullname: "fullName",
  universityid: "universityId",
  major: "major",
  githuburl: "githubUrl",
  linkedinurl: "linkedInUrl",
};

const passwordFields: Record<string, keyof ChangePasswordRequest> = {
  currentpassword: "currentPassword",
  newpassword: "newPassword",
  confirmnewpassword: "confirmNewPassword",
};

function toProfileFormValues(profile: UserProfile): ProfileFormValues {
  return {
    fullName: profile.fullName,
    universityId: profile.universityId?.toString() ?? "",
    major: profile.major ?? "",
    githubUrl: profile.githubUrl ?? "",
    linkedInUrl: profile.linkedInUrl ?? "",
  };
}

function getAvatarSrc(avatarUrl: string | null): string | undefined {
  if (!avatarUrl) return undefined;
  const apiUrl = import.meta.env.VITE_API_URL;
  return apiUrl ? new URL(avatarUrl, apiUrl).toString() : avatarUrl;
}

function ProfileGlyph({
  kind,
  ...props
}: {
  kind:
    | "mail"
    | "person"
    | "lock"
    | "school"
    | "code"
    | "briefcase"
    | "camera"
    | "github"
    | "linkedin"
    | "visibility"
    | "visibilityOff";
} & SvgIconProps) {
  const paths = {
    mail: "M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5z",
    person: "M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-5 0-9 2.5-9 5v3h18v-3c0-2.5-4-5-9-5z",
    lock: "M18 8h-1V6a5 5 0 0 0-10 0v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zM9 6a3 3 0 0 1 6 0v2H9z",
    school: "M12 3 1 9l11 6 9-4.91V17h2V9zm-7 9.18V17l7 4 7-4v-4.82l-7 3.82z",
    code: "M8.7 16.6 4.1 12l4.6-4.6L7.3 6 1.3 12l6 6zm6.6 0 4.6-4.6-4.6-4.6L16.7 6l6 6-6 6zM13.9 4l-4 16h2.1l4-16z",
    briefcase: "M10 4V3h4v1h5a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm2 0v1h-2V4zm7 5H5v10h14z",
    camera: "M12 12a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm8-5h-3.2l-1.8-2H9L7.2 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zm-8 13a5 5 0 1 1 0-10 5 5 0 0 1 0 10z",
    github: "M12 .8a11.2 11.2 0 0 0-3.5 21.8c.6.1.8-.2.8-.6v-2c-3.1.7-3.8-1.3-3.8-1.3-.5-1.3-1.2-1.6-1.2-1.6-1-.7.1-.7.1-.7 1.1.1 1.7 1.1 1.7 1.1 1 .1.8 2.1 3.4 1.6.1-.8.4-1.3.7-1.6-2.5-.3-5.1-1.3-5.1-5.5 0-1.2.4-2.2 1.1-3-.1-.3-.5-1.5.1-3 0 0 .9-.3 3.1 1.1a10.8 10.8 0 0 1 5.7 0c2.2-1.4 3.1-1.1 3.1-1.1.6 1.5.2 2.7.1 3 .7.8 1.1 1.8 1.1 3 0 4.2-2.6 5.2-5.1 5.5.4.4.8 1 .8 2v3c0 .4.2.7.8.6A11.2 11.2 0 0 0 12 .8",
    linkedin: "M5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM3 9h4v12H3zm6 0h4v1.7c.6-1.1 1.8-2 3.7-2 3.9 0 4.3 2.5 4.3 5.7V21h-4v-5.8c0-1.4 0-3.2-2-3.2s-2.3 1.5-2.3 3.1V21H9z",
    visibility: "M12 5c-5 0-9.3 3.1-11 7 1.7 3.9 6 7 11 7s9.3-3.1 11-7c-1.7-3.9-6-7-11-7zm0 12a5 5 0 1 1 0-10 5 5 0 0 1 0 10z",
    visibilityOff: "M2 4.3 3.3 3 21 20.7 19.7 22l-3.1-3.1a11.5 11.5 0 0 1-4.6 1.1c-5 0-9.3-3.1-11-7a12.6 12.6 0 0 1 4.1-5.1zM12 5c5 0 9.3 3.1 11 7a12 12 0 0 1-3.3 4.5l-3-3A5 5 0 0 0 10 7.3L8.2 5.5A12 12 0 0 1 12 5z",
  };
  return <SvgIcon {...props}><path d={paths[kind]} /></SvgIcon>;
}

function getRoleLabel(role: UserProfile["role"]): string {
  if (role === "Student") return "Sinh viên";
  if (role === "Company") return "Công ty";
  return "Quản trị";
}

export default function ProfilePage() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["user-profile", user?.id],
    queryFn: () => {
      if (!user) throw new Error("Không tìm thấy người dùng đang đăng nhập.");
      return getUser(user.id);
    },
    enabled: Boolean(user),
  });

  if (!user) {
    return <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}><Alert severity="info">Không tìm thấy người dùng đang đăng nhập.</Alert></Container>;
  }
  if (query.isPending) {
    return <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}><Skeleton variant="rounded" height={160} /><Skeleton variant="rounded" height={150} sx={{ mt: 1 }} /><Skeleton variant="rounded" height={340} sx={{ mt: 3 }} /></Container>;
  }
  if (query.isError) {
    return <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}><Alert severity="error" action={<Button color="inherit" size="small" onClick={() => query.refetch()}>Thử lại</Button>}>{getAuthApiError(query.error).message}</Alert></Container>;
  }
  if (!query.data) {
    return <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}><Alert severity="info">Không tìm thấy hồ sơ người dùng.</Alert></Container>;
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <ProfileEditor profile={query.data} email={user.email} />
    </Container>
  );
}

function ProfileEditor({ profile, email }: { profile: UserProfile; email: string }) {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);
  const [avatarServerError, setAvatarServerError] = useState<string | null>(null);
  const [avatarFieldError, setAvatarFieldError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ProfileFormValues>({ defaultValues: toProfileFormValues(profile) });

  const updateMutation = useMutation({
    mutationFn: updateMe,
    onSuccess: (updatedProfile) => {
      queryClient.setQueryData(["user-profile", profile.id], updatedProfile);
      reset(toProfileFormValues(updatedProfile));
      setServerError(null);
      setSuccessMessage("Đã cập nhật hồ sơ.");
    },
    onError: (error: unknown) => {
      const apiError = getAuthApiError(error);
      setServerError(apiError.message);
      setSuccessMessage(null);
      for (const [field, messages] of Object.entries(apiError.errors)) {
        const formField = profileFields[field.toLowerCase()];
        if (formField && messages.length > 0) setError(formField, { type: "server", message: messages.join(" ") });
      }
    },
  });
  const avatarMutation = useMutation({
    mutationFn: uploadAvatar,
    onSuccess: async ({ avatarUrl }) => {
      queryClient.setQueryData<UserProfile>(["user-profile", profile.id], (currentProfile) => currentProfile ? { ...currentProfile, avatarUrl } : currentProfile);
      setAvatarServerError(null);
      setAvatarFieldError(null);
      await queryClient.invalidateQueries({ queryKey: ["user-profile", profile.id] });
    },
    onError: (error: unknown) => {
      const apiError = getAuthApiError(error);
      setAvatarServerError(apiError.message);
      setAvatarFieldError(apiError.errors.file?.join(" ") ?? null);
    },
  });

  const onSubmit = (values: ProfileFormValues) => {
    setServerError(null);
    setSuccessMessage(null);
    const request: UpdateMeRequest = { fullName: values.fullName.trim() };
    if (profile.role === "Student") {
      request.universityId = values.universityId ? Number(values.universityId) : null;
      request.major = values.major.trim() || null;
      request.githubUrl = values.githubUrl.trim() || null;
      request.linkedInUrl = values.linkedInUrl.trim() || null;
    }
    updateMutation.mutate(request);
  };

  const roleColor = profile.role === "Student" ? theme.palette.primary.main : profile.role === "Company" ? theme.palette.secondary.main : theme.palette.error.main;
  const roleTextColor = profile.role === "Student" ? theme.palette.primary.dark : profile.role === "Company" ? theme.palette.secondary.dark : theme.palette.error.dark;

  return (
    <Stack spacing={3} sx={{ "@keyframes profile-enter": { from: { opacity: 0, transform: "translateY(12px)" }, to: { opacity: 1, transform: "translateY(0)" } }, animation: "profile-enter 280ms ease-out both", "@media (prefers-reduced-motion: reduce)": { animation: "none" } }}>
      <Box>
        <Box sx={{ height: 160, position: "relative", overflow: "hidden", borderRadius: "16px 16px 0 0", background: `linear-gradient(120deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})` }}>
          <Box sx={{ position: "absolute", width: 220, height: 220, borderRadius: "50%", bgcolor: alpha(theme.palette.common.white, 0.1), right: "8%", top: -110 }} />
          <Box sx={{ position: "absolute", width: 140, height: 140, borderRadius: "50%", bgcolor: alpha(theme.palette.common.white, 0.08), right: "30%", bottom: -85 }} />
          <Box sx={{ position: "absolute", width: 72, height: 72, borderRadius: "50%", bgcolor: alpha(theme.palette.common.white, 0.12), left: "12%", top: 26 }} />
        </Box>
        <Paper variant="outlined" sx={{ position: "relative", mt: 0, px: { xs: 2, md: 4 }, pb: 3, pt: { xs: 0, md: 2 }, borderRadius: "0 0 16px 16px", overflow: "visible" }}>
          <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, alignItems: { xs: "flex-start", md: "center" }, gap: 2.5 }}>
            <Box sx={{ position: "relative", mt: { xs: -7, md: -9 }, flexShrink: 0 }}>
              <Avatar src={getAvatarSrc(profile.avatarUrl)} alt={`Ảnh đại diện ${profile.fullName}`} sx={{ width: 112, height: 112, border: `4px solid ${theme.palette.background.paper}`, boxShadow: theme.shadows[3], bgcolor: "transparent", background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`, color: theme.palette.primary.contrastText, fontSize: 40, fontWeight: 700 }}>{profile.fullName.trim().charAt(0).toUpperCase() || "?"}</Avatar>
              <Tooltip title="Đổi ảnh đại diện">
                <IconButton component="label" disabled={avatarMutation.isPending} aria-label="Đổi ảnh đại diện" sx={{ position: "absolute", right: 0, bottom: 0, width: 36, height: 36, bgcolor: "background.paper", color: "primary.main", border: 1, borderColor: "divider", boxShadow: 1, "&:hover": { bgcolor: "action.hover" } }}>
                  <ProfileGlyph kind="camera" fontSize="small" />
                  <input hidden type="file" accept="image/jpeg,image/png" onChange={(event) => { const file = event.target.files?.[0]; if (file) { setAvatarServerError(null); setAvatarFieldError(null); avatarMutation.mutate(file); } event.target.value = ""; }} />
                </IconButton>
              </Tooltip>
            </Box>
            <Box sx={{ minWidth: 0, flex: 1, pt: { xs: 0, md: 1 } }}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ mb: 0.75, alignItems: { xs: "flex-start", sm: "center" } }}>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>{profile.fullName}</Typography>
                <Chip size="small" label={getRoleLabel(profile.role)} sx={{ bgcolor: alpha(roleColor, 0.12), color: roleTextColor, fontWeight: 600 }} />
              </Stack>
              <Stack direction="row" spacing={0.75} sx={{ color: "text.secondary", alignItems: "center" }}>
                <ProfileGlyph kind="mail" fontSize="small" /><Typography variant="body2">{email}</Typography>
              </Stack>
              {profile.role === "Student" && <Stack direction="row" spacing={0.5} sx={{ mt: 1 }}>
                {profile.githubUrl && <Tooltip title="GitHub"><IconButton component="a" href={profile.githubUrl} target="_blank" rel="noreferrer" aria-label="GitHub" size="small" color="primary"><ProfileGlyph kind="github" fontSize="small" /></IconButton></Tooltip>}
                {profile.linkedInUrl && <Tooltip title="LinkedIn"><IconButton component="a" href={profile.linkedInUrl} target="_blank" rel="noreferrer" aria-label="LinkedIn" size="small" color="primary"><ProfileGlyph kind="linkedin" fontSize="small" /></IconButton></Tooltip>}
              </Stack>}
            </Box>
            {avatarMutation.isPending && <CircularProgress size={24} aria-label="Đang tải ảnh đại diện" />}
          </Box>
          {(avatarServerError || avatarFieldError) && <Alert severity="error" sx={{ mt: 2 }}>{avatarServerError || avatarFieldError}</Alert>}
        </Paper>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "4fr 8fr" }, gap: 3, alignItems: "start" }}>
        <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 3 }, borderRadius: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>Tổng quan</Typography>
          <Stack spacing={2}>
            <OverviewRow icon="mail" label="Email" value={email} />
            <OverviewRow icon="briefcase" label="Vai trò" value={getRoleLabel(profile.role)} />
            {profile.role === "Student" && profile.universityId != null && <OverviewRow icon="school" label="Mã trường" value={profile.universityId} />}
            {profile.role === "Student" && profile.major && <OverviewRow icon="person" label="Chuyên ngành" value={profile.major} />}
          </Stack>
          <Typography variant="caption" sx={{ display: "block", mt: 3, pt: 2, borderTop: 1, borderColor: "divider", color: "text.secondary" }}>Ảnh đại diện hỗ trợ JPEG hoặc PNG, tối đa 5 MB.</Typography>
        </Paper>

        <Paper variant="outlined" sx={{ overflow: "hidden", borderRadius: 3 }}>
          <Tabs value={tab} onChange={(_, value: number) => setTab(value)} aria-label="Thiết lập hồ sơ" sx={{ px: { xs: 1, md: 2 }, borderBottom: 1, borderColor: "divider", "& .MuiTabs-indicator": { height: 3, borderRadius: 3 } }}>
            <Tab icon={<ProfileGlyph kind="person" />} iconPosition="start" label="Thông tin cá nhân" sx={{ textTransform: "none", minHeight: 56 }} />
            {profile.role === "Company" && <Tab icon={<ProfileGlyph kind="briefcase" />} iconPosition="start" label="Hồ sơ công ty" sx={{ textTransform: "none", minHeight: 56 }} />}
            <Tab icon={<ProfileGlyph kind="lock" />} iconPosition="start" label="Bảo mật" sx={{ textTransform: "none", minHeight: 56 }} />
          </Tabs>
          <Box sx={{ p: { xs: 2, md: 3 } }}>
            {tab === 0 ? (
              <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
                <Stack spacing={2.5}>
                  {serverError && <Alert severity="error">{serverError}</Alert>}
                  {successMessage && <Alert severity="success">{successMessage}</Alert>}
                  <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
                    <TextField label="Email" value={email} disabled fullWidth />
                    <TextField label="Họ và tên" required fullWidth {...register("fullName", { required: "Họ tên là bắt buộc.", validate: (value) => Boolean(value.trim()) || "Họ tên là bắt buộc." })} error={Boolean(errors.fullName)} helperText={errors.fullName?.message} />
                    {profile.role === "Student" && <>
                      <TextField label="Mã trường" type="number" fullWidth {...register("universityId", { validate: (value) => !value || (Number.isInteger(Number(value)) && Number(value) > 0) || "Mã trường phải là số nguyên dương." })} error={Boolean(errors.universityId)} helperText={errors.universityId?.message} />
                      <TextField label="Chuyên ngành" fullWidth {...register("major", { maxLength: { value: 100, message: "Chuyên ngành không được vượt quá 100 ký tự." } })} error={Boolean(errors.major)} helperText={errors.major?.message} />
                      <TextField label="GitHub URL" fullWidth {...register("githubUrl", { maxLength: { value: 300, message: "GitHub URL không được vượt quá 300 ký tự." } })} error={Boolean(errors.githubUrl)} helperText={errors.githubUrl?.message} slotProps={{ input: { startAdornment: <InputAdornment position="start"><ProfileGlyph kind="github" fontSize="small" color="action" /></InputAdornment> } }} />
                      <TextField label="LinkedIn URL" fullWidth {...register("linkedInUrl", { maxLength: { value: 300, message: "LinkedIn URL không được vượt quá 300 ký tự." } })} error={Boolean(errors.linkedInUrl)} helperText={errors.linkedInUrl?.message} slotProps={{ input: { startAdornment: <InputAdornment position="start"><ProfileGlyph kind="linkedin" fontSize="small" color="action" /></InputAdornment> } }} />
                    </>}
                  </Box>
                  <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
                    <Button type="button" variant="text" onClick={() => { reset(toProfileFormValues(profile)); setServerError(null); setSuccessMessage(null); }}>Hủy thay đổi</Button>
                    <Button type="submit" variant="contained" disabled={updateMutation.isPending} sx={{ minWidth: 160 }}>{updateMutation.isPending ? "Đang lưu..." : "Lưu hồ sơ"}</Button>
                  </Stack>
                </Stack>
              </Box>
            ) : profile.role === "Company" && tab === 1 ? (
              <CompanyProfileEditor userId={profile.id} />
            ) : <PasswordEditor />}
          </Box>
        </Paper>
      </Box>
    </Stack>
  );
}

type CompanyProfileFormValues = {
  companyName: string;
  website: string;
  address: string;
  description: string;
};

function CompanyProfileEditor({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(false);
  const companyQuery = useQuery({
    queryKey: ["company-profile", userId],
    queryFn: () => getCompanyById(userId),
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CompanyProfileFormValues>({
    defaultValues: { companyName: "", website: "", address: "", description: "" },
  });
  const mutation = useMutation({
    mutationFn: updateCompanyProfile,
    onSuccess: (company) => {
      queryClient.setQueryData(["company-profile", userId], company);
      reset({ companyName: company.companyName, website: company.website ?? "", address: company.address ?? "", description: company.description ?? "" });
      setSaved(true);
    },
  });

  useEffect(() => {
    if (!companyQuery.isSuccess) return;
    const company = companyQuery.data;
    reset({
      companyName: company?.companyName ?? "",
      website: company?.website ?? "",
      address: company?.address ?? "",
      description: company?.description ?? "",
    });
  }, [companyQuery.data, companyQuery.isSuccess, reset]);

  const onSubmit = (values: CompanyProfileFormValues) => {
    const request: UpdateCompanyProfileRequest = {
      companyName: values.companyName.trim(),
      website: values.website.trim() || null,
      address: values.address.trim() || null,
      description: values.description.trim() || null,
      logoUrl: companyQuery.data?.logoUrl ?? null,
    };
    mutation.mutate(request);
  };

  if (companyQuery.isPending) {
    return <Stack spacing={2}><Skeleton width="60%" height={40} /><Skeleton height={56} /><Skeleton height={56} /><Skeleton variant="rounded" height={120} /></Stack>;
  }
  if (companyQuery.isError) {
    return <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => companyQuery.refetch()}>Thử lại</Button>}>Không thể tải hồ sơ công ty.</Alert>;
  }

  return (
    <>
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack spacing={2.5}>
          {mutation.isError && <Alert severity="error">Không thể lưu hồ sơ công ty. Vui lòng kiểm tra thông tin và thử lại.</Alert>}
          <TextField label="Tên công ty" required fullWidth {...register("companyName", { required: "Tên công ty là bắt buộc.", validate: (value) => Boolean(value.trim()) || "Tên công ty là bắt buộc.", maxLength: { value: 200, message: "Tên công ty tối đa 200 ký tự." } })} error={Boolean(errors.companyName)} helperText={errors.companyName?.message} />
          <TextField label="Website" fullWidth {...register("website", { maxLength: { value: 300, message: "Website tối đa 300 ký tự." } })} error={Boolean(errors.website)} helperText={errors.website?.message} />
          <TextField label="Địa chỉ" fullWidth {...register("address", { maxLength: { value: 300, message: "Địa chỉ tối đa 300 ký tự." } })} error={Boolean(errors.address)} helperText={errors.address?.message} />
          <TextField label="Mô tả" fullWidth multiline minRows={4} {...register("description")} />
          <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
            <Button type="submit" variant="contained" disabled={mutation.isPending} sx={{ minWidth: 160 }}>{mutation.isPending ? "Đang lưu..." : "Lưu hồ sơ công ty"}</Button>
          </Stack>
        </Stack>
      </Box>
      <Snackbar open={saved} autoHideDuration={4000} onClose={() => setSaved(false)} message="Đã lưu hồ sơ công ty" />
    </>
  );
}

function OverviewRow({ icon, label, value }: { icon: "mail" | "person" | "lock" | "school" | "code" | "briefcase"; label: string; value: string | number }) {
  return <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}><Box sx={{ width: 34, height: 34, borderRadius: 2, display: "grid", placeItems: "center", bgcolor: "action.hover", color: "primary.main", flexShrink: 0 }}><ProfileGlyph kind={icon} fontSize="small" /></Box><Box sx={{ minWidth: 0 }}><Typography variant="caption" sx={{ color: "text.secondary", display: "block" }}>{label}</Typography><Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{value}</Typography></Box></Stack>;
}

function PasswordEditor() {
  const [visible, setVisible] = useState({ currentPassword: false, newPassword: false, confirmNewPassword: false });
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordRequest>();
  const mutation = useMutation({
    mutationFn: changePassword,
    onSuccess: () => { reset(); setServerError(null); setSuccessMessage("Đổi mật khẩu thành công."); },
    onError: (error: unknown) => {
      const apiError = getAuthApiError(error);
      setServerError(apiError.message);
      setSuccessMessage(null);
      for (const [field, messages] of Object.entries(apiError.errors)) {
        const formField = passwordFields[field.toLowerCase()];
        if (formField && messages.length > 0) setError(formField, { type: "server", message: messages.join(" ") });
      }
    },
  });
  const onSubmit = (values: ChangePasswordRequest) => { setServerError(null); setSuccessMessage(null); mutation.mutate(values); };
  const passwordField = (name: keyof ChangePasswordRequest, label: string, autoComplete: string, rules: RegisterOptions<ChangePasswordRequest, keyof ChangePasswordRequest>) => <TextField key={name} label={label} type={visible[name] ? "text" : "password"} autoComplete={autoComplete} {...register(name, rules)} error={Boolean(errors[name])} helperText={errors[name]?.message} slotProps={{ input: { endAdornment: <InputAdornment position="end"><IconButton aria-label={visible[name] ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setVisible((state) => ({ ...state, [name]: !state[name] }))} edge="end"><ProfileGlyph kind={visible[name] ? "visibilityOff" : "visibility"} fontSize="small" /></IconButton></InputAdornment> } }} />;

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <Stack spacing={2.5}>
        <Box><Typography variant="h6">Đổi mật khẩu</Typography><Typography variant="body2" sx={{ color: "text.secondary" }}>Chọn mật khẩu mới để bảo vệ tài khoản của bạn.</Typography></Box>
        {serverError && <Alert severity="error">{serverError}</Alert>}
        {successMessage && <Alert severity="success">{successMessage}</Alert>}
        <Stack spacing={2} sx={{ maxWidth: 480 }}>
          {passwordField("currentPassword", "Mật khẩu hiện tại", "current-password", { required: "Mật khẩu hiện tại là bắt buộc." })}
          {passwordField("newPassword", "Mật khẩu mới", "new-password", { required: "Mật khẩu mới là bắt buộc.", minLength: { value: 8, message: "Mật khẩu mới phải có ít nhất 8 ký tự." } })}
          {passwordField("confirmNewPassword", "Nhập lại mật khẩu mới", "new-password", { required: "Vui lòng nhập lại mật khẩu mới.", validate: (value: string, formValues: ChangePasswordRequest) => value === formValues.newPassword || "Mật khẩu nhập lại không khớp." })}
        </Stack>
        <Stack direction="row" sx={{ justifyContent: "flex-end" }}><Button type="submit" variant="contained" disabled={mutation.isPending} sx={{ minWidth: 160 }}>{mutation.isPending ? "Đang cập nhật..." : "Đổi mật khẩu"}</Button></Stack>
      </Stack>
    </Box>
  );
}
