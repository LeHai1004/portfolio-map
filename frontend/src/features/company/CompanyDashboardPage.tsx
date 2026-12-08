import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Pagination,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  getCompanyById,
  updateCompanyProfile,
  type CompanyProfileDto,
  type UpdateCompanyProfileRequest,
} from "../../api/companiesApi";
import { getAuthApiError } from "../auth/authApi";
import {
  getSentContacts,
  type ContactDto,
} from "../../api/contactsApi";
import {
  getSavedProjects,
  removeSavedProject,
  type SavedProjectDto,
} from "../../api/savedProjectsApi";
import { useAuth } from "../auth/authContextStore";

const pageSize = 10;

export default function CompanyDashboardPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState(0);
  const [savedPage, setSavedPage] = useState(1);
  const [sentPage, setSentPage] = useState(1);
  const queryClient = useQueryClient();

  const profileQuery = useQuery({
    queryKey: ["company-profile", user?.id],
    queryFn: () => {
      if (!user) throw new Error("Không tìm thấy người dùng đang đăng nhập.");
      return getCompanyById(user.id);
    },
    enabled: user?.role === "Company",
  });
  const savedQuery = useQuery({
    queryKey: ["saved-projects", savedPage],
    queryFn: () => getSavedProjects(savedPage, pageSize),
    enabled: tab === 1,
  });
  const sentQuery = useQuery({
    queryKey: ["contacts", "sent", sentPage],
    queryFn: () => getSentContacts(sentPage, pageSize),
    enabled: tab === 2,
  });
  const removeMutation = useMutation({
    mutationFn: removeSavedProject,
    onSuccess: async (_result, projectId) => {
      const currentItems = savedQuery.data?.items ?? [];
      if (
        savedPage > 1 &&
        currentItems.length === 1 &&
        currentItems[0].project.id === projectId
      ) {
        setSavedPage((current) => Math.max(1, current - 1));
      }
      await queryClient.invalidateQueries({ queryKey: ["saved-projects"] });
    },
  });

  if (!user || user.role !== "Company") {
    return <Alert severity="error">Bạn không có quyền truy cập trang này.</Alert>;
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, sm: 5 } }}>
      <Stack spacing={3}>
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
            Khu vực công ty
          </Typography>
          <Typography color="text.secondary">
            Quản lý hồ sơ, dự án đã lưu và lời nhắn đã gửi.
          </Typography>
        </Box>
        <Tabs
          value={tab}
          onChange={(_, value: number) => setTab(value)}
          variant="scrollable"
          aria-label="Khu vực công ty"
        >
          <Tab label="Hồ sơ công ty" />
          <Tab label="Dự án đã lưu" />
          <Tab label="Đã liên hệ" />
        </Tabs>
        {tab === 0 &&
          (profileQuery.isPending ? (
            <Skeleton variant="rounded" height={320} />
          ) : profileQuery.isError ? (
            <Alert
              severity="error"
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => profileQuery.refetch()}
                >
                  Thử lại
                </Button>
              }
            >
              Không thể tải hồ sơ công ty.
            </Alert>
          ) : (
            <CompanyProfileEditor
              key={user.id}
              userId={user.id}
              profile={profileQuery.data}
            />
          ))}
        {tab === 1 && (
          <PagedPanel
            isPending={savedQuery.isPending}
            isError={savedQuery.isError}
            onRetry={() => void savedQuery.refetch()}
            totalItems={savedQuery.data?.totalItems ?? 0}
            page={savedPage}
            onPageChange={setSavedPage}
            empty={savedQuery.data?.items.length === 0}
            emptyMessage="Bạn chưa lưu dự án nào."
          >
            {savedQuery.data?.items.map((item) => (
              <SavedProjectCard
                key={item.project.id}
                item={item}
                isRemoving={
                  removeMutation.isPending &&
                  removeMutation.variables === item.project.id
                }
                onRemove={() => removeMutation.mutate(item.project.id)}
              />
            ))}
            {removeMutation.isError && (
              <Alert severity="error">Không thể bỏ lưu dự án.</Alert>
            )}
          </PagedPanel>
        )}
        {tab === 2 && (
          <PagedPanel
            isPending={sentQuery.isPending}
            isError={sentQuery.isError}
            onRetry={() => void sentQuery.refetch()}
            totalItems={sentQuery.data?.totalItems ?? 0}
            page={sentPage}
            onPageChange={setSentPage}
            empty={sentQuery.data?.items.length === 0}
            emptyMessage="Bạn chưa gửi lời nhắn nào."
          >
            {sentQuery.data?.items.map((message) => (
              <SentContactCard key={message.id} message={message} />
            ))}
          </PagedPanel>
        )}
      </Stack>
    </Container>
  );
}

function CompanyProfileEditor({
  userId,
  profile,
}: {
  userId: string;
  profile: CompanyProfileDto | null;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<UpdateCompanyProfileRequest>({
    companyName: profile?.companyName ?? "",
    website: profile?.website ?? "",
    address: profile?.address ?? "",
    description: profile?.description ?? "",
    logoUrl: profile?.logoUrl ?? "",
  });
  const mutation = useMutation({
    mutationFn: updateCompanyProfile,
    onSuccess: async (updated) => {
      queryClient.setQueryData(["company-profile", userId], updated);
      await queryClient.invalidateQueries({ queryKey: ["company-profile"] });
    },
  });
  const mutationError = mutation.isError
    ? getAuthApiError(mutation.error)
    : null;

  const updateField = (field: keyof UpdateCompanyProfileRequest, value: string) =>
    setForm((current) => ({ ...current, [field]: value }));

  return (
    <Stack
      component="form"
      spacing={2}
      onSubmit={(event) => {
        event.preventDefault();
        mutation.mutate({
          companyName: form.companyName.trim(),
          website: form.website?.trim() || null,
          address: form.address?.trim() || null,
          description: form.description?.trim() || null,
          logoUrl: form.logoUrl?.trim() || null,
        });
      }}
    >
      {mutation.isSuccess && (
        <Alert severity="success">Đã cập nhật hồ sơ công ty.</Alert>
      )}
      {mutation.isError && (
        <Alert severity="error">
          {mutationError?.message ?? "Không thể cập nhật hồ sơ công ty."}
        </Alert>
      )}
      <TextField
        label="Tên công ty"
        required
        value={form.companyName}
        onChange={(event) => updateField("companyName", event.target.value)}
        error={Boolean(mutationError?.errors.companyName?.length)}
        helperText={mutationError?.errors.companyName?.[0]}
        slotProps={{ htmlInput: { maxLength: 200 } }}
      />
      <TextField
        label="Website"
        type="url"
        value={form.website ?? ""}
        onChange={(event) => updateField("website", event.target.value)}
        error={Boolean(mutationError?.errors.website?.length)}
        helperText={mutationError?.errors.website?.[0]}
        slotProps={{ htmlInput: { maxLength: 300 } }}
      />
      <TextField
        label="Địa chỉ"
        value={form.address ?? ""}
        onChange={(event) => updateField("address", event.target.value)}
        error={Boolean(mutationError?.errors.address?.length)}
        helperText={mutationError?.errors.address?.[0]}
        slotProps={{ htmlInput: { maxLength: 300 } }}
      />
      <TextField
        label="Mô tả"
        multiline
        minRows={3}
        value={form.description ?? ""}
        onChange={(event) => updateField("description", event.target.value)}
        error={Boolean(mutationError?.errors.description?.length)}
        helperText={mutationError?.errors.description?.[0]}
      />
      <TextField
        label="URL logo"
        type="url"
        value={form.logoUrl ?? ""}
        onChange={(event) => updateField("logoUrl", event.target.value)}
        error={Boolean(mutationError?.errors.logoUrl?.length)}
        helperText={mutationError?.errors.logoUrl?.[0]}
        slotProps={{ htmlInput: { maxLength: 500 } }}
      />
      <Button
        type="submit"
        variant="contained"
        disabled={mutation.isPending || !form.companyName.trim()}
        sx={{ alignSelf: "flex-start" }}
      >
        {mutation.isPending ? "Đang lưu..." : "Lưu hồ sơ"}
      </Button>
    </Stack>
  );
}

function PagedPanel({
  children,
  isPending,
  isError,
  onRetry,
  totalItems,
  page,
  onPageChange,
  empty,
  emptyMessage,
}: {
  children: ReactNode;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  totalItems: number;
  page: number;
  onPageChange: (page: number) => void;
  empty: boolean;
  emptyMessage: string;
}) {
  if (isPending) return <Skeleton variant="rounded" height={240} />;
  if (isError) {
    return (
      <Alert severity="error" action={<Button onClick={onRetry}>Thử lại</Button>}>
        Không thể tải dữ liệu.
      </Alert>
    );
  }
  if (empty) return <Alert severity="info">{emptyMessage}</Alert>;

  return (
    <Stack spacing={2}>
      {children}
      {totalItems > pageSize && (
        <Pagination
          count={Math.ceil(totalItems / pageSize)}
          page={page}
          onChange={(_, value) => onPageChange(value)}
          sx={{ alignSelf: "center" }}
        />
      )}
    </Stack>
  );
}

function SavedProjectCard({
  item,
  isRemoving,
  onRemove,
}: {
  item: SavedProjectDto;
  isRemoving: boolean;
  onRemove: () => void;
}) {
  return (
    <Card variant="outlined">
      <CardContent sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Avatar
          variant="rounded"
          src={item.project.thumbnailUrl ?? undefined}
          alt=""
          sx={{ width: 64, height: 64 }}
        >
          {item.project.type}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" noWrap>
            {item.project.title}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {item.project.type}
          </Typography>
        </Box>
        <Button
          component={RouterLink}
          to={`/projects/${item.project.id}`}
          size="small"
        >
          Mở
        </Button>
        <Button
          color="error"
          size="small"
          disabled={isRemoving}
          onClick={onRemove}
        >
          Bỏ lưu
        </Button>
      </CardContent>
    </Card>
  );
}

function SentContactCard({ message }: { message: ContactDto }) {
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6">{message.subject}</Typography>
        <Typography variant="body2" color="text.secondary">
          Gửi tới {message.toName}
          {message.projectTitle ? ` · ${message.projectTitle}` : ""}
        </Typography>
        <Typography sx={{ mt: 1, whiteSpace: "pre-line" }}>
          {message.content}
        </Typography>
        {message.projectId && (
          <Button
            component={RouterLink}
            to={`/projects/${message.projectId}`}
            size="small"
            sx={{ mt: 1 }}
          >
            Xem dự án
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
