import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { alpha, useTheme, type SxProps, type Theme } from "@mui/material/styles";
import { Link as RouterLink } from "react-router-dom";
import useMediaQuery from "@mui/material/useMediaQuery";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Fade,
  ListItemButton,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  SvgIcon,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { getInbox, markInboxMessageAsRead, type InboxMessageDto } from "../../api/contactsApi";
import { getCompanyById } from "../../api/companiesApi";

function MailGlyph({ sx }: { sx?: SxProps<Theme> }) {
  return <SvgIcon sx={sx}><path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5z" /></SvgIcon>;
}

function MailOutlineIcon({ sx }: { sx?: SxProps<Theme> }) {
  return <SvgIcon sx={sx}><path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 14H4V8l8 5 8-5zm-8-7L4 6h16z" /></SvgIcon>;
}

function FolderGlyph() {
  return <SvgIcon><path d="M10 4H2v16h20V6H12l-2-2zm10 14H4V8h16v10z" /></SvgIcon>;
}

function CompanyProfileGlyph() {
  return <SvgIcon><path d="M12 7V3H2v18h20V7H12ZM6 7h2v2H6V7Zm0 4h2v2H6v-2Zm0 4h2v2H6v-2Zm4-8h2v2h-2V7Zm0 4h2v2h-2v-2Zm0 4h2v2h-2v-2Zm8 4h-4v-4h4v4Z" /></SvgIcon>;
}

function ReplyGlyph() {
  return <SvgIcon><path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11Z" /></SvgIcon>;
}

function formatRelativeDate(value: string): string {
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return "Vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ngày trước`;
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(new Date(value));
}

function formatFullDate(value: string): string {
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeStyle: "short" }).format(new Date(value));
}

function InboxLoading() {
  return <Paper variant="outlined" sx={{ minHeight: 520, p: 2, display: "grid", gridTemplateColumns: { xs: "1fr", lg: "360px minmax(0, 1fr)" }, gap: 2 }}><Stack spacing={1.5}>{[0, 1, 2, 3].map((item) => <Paper key={item} variant="outlined" sx={{ p: 2 }}><Stack direction="row" spacing={1.5}><Skeleton variant="circular" width={40} height={40} /><Box sx={{ flex: 1 }}><Skeleton width="45%" /><Skeleton width="75%" /><Skeleton width="35%" /></Box></Stack></Paper>)}</Stack><Paper variant="outlined" sx={{ p: 3 }}><Skeleton width="58%" height={38} /><Skeleton width="32%" /><Divider sx={{ my: 3 }} /><Skeleton width="100%" /><Skeleton width="92%" /><Skeleton width="80%" /></Paper></Paper>;
}

function InboxEmptyState() {
  return (
    <Paper variant="outlined" sx={{ height: { xs: "auto", lg: "calc(100vh - 220px)" }, minHeight: 520, p: 0, overflow: "hidden" }}>
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", width: "100%", minHeight: 480, px: 3 }}>
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", width: "100%", maxWidth: 460 }}>
          <Box sx={{ position: "relative", width: 160, height: 160, mb: 3 }}>
            <Box sx={(t) => ({ width: "100%", height: "100%", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: `linear-gradient(135deg, ${alpha(t.palette.primary.main, 0.12)}, ${alpha(t.palette.secondary.main, 0.12)})` })}>
              <MailOutlineIcon sx={{ fontSize: 64, color: "primary.main" }} />
            </Box>
            <Box sx={{ position: "absolute", top: 24, left: 12, width: 10, height: 10, borderRadius: "50%", bgcolor: (t) => alpha(t.palette.primary.main, 0.5) }} />
            <Box sx={{ position: "absolute", top: 28, right: 8, width: 14, height: 14, borderRadius: "50%", bgcolor: "secondary.main" }} />
            <Box sx={{ position: "absolute", bottom: 10, right: 44, width: 8, height: 8, borderRadius: "50%", bgcolor: (t) => alpha(t.palette.secondary.main, 0.7) }} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>Hộp thư đang trống</Typography>
          <Typography variant="body1" sx={{ mt: 1, color: "text.secondary" }}>
            Khi công ty quan tâm đến dự án của bạn, lời nhắn sẽ xuất hiện tại đây.
          </Typography>
          <Box sx={{ display: "flex", gap: 1.5, justifyContent: "center", mt: 3 }}>
            <Button component={RouterLink} to="/profile" variant="outlined">Cập nhật hồ sơ</Button>
            <Button component={RouterLink} to="/projects/new" variant="contained">Thả ghim dự án</Button>
          </Box>
        </Box>
      </Box>
    </Paper>
  );
}

export default function InboxPage() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("lg"));
  const prefersReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const queryClient = useQueryClient();
  const [selectedMessageId, setSelectedMessageId] = useState<number | null>(null);
  const [keptSelectedReadId, setKeptSelectedReadId] = useState<number | null>(null);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [replyingToMessageId, setReplyingToMessageId] = useState<number | null>(null);
  const [replyNotice, setReplyNotice] = useState<string | null>(null);
  const readRequestIds = useRef(new Set<number>());
  const inboxQuery = useQuery({ queryKey: ["contacts", "inbox"], queryFn: getInbox });
  const messages = inboxQuery.data ?? [];
  const markReadMutation = useMutation({
    mutationFn: markInboxMessageAsRead,
    onSuccess: async (message) => {
      if (!message) return;
      if (filter === "unread" && selectedMessageId === message.id) {
        setKeptSelectedReadId(message.id);
      }
      queryClient.setQueryData<InboxMessageDto[]>(["contacts", "inbox"], (current) =>
        current?.map((item) => item.id === message.id ? message : item),
      );
      await queryClient.invalidateQueries({ queryKey: ["contacts", "inbox"] });
    },
    onError: (_error, messageId) => {
      readRequestIds.current.delete(messageId);
    },
  });

  const requestRead = useCallback((messageId: number) => {
    if (readRequestIds.current.has(messageId)) return;
    readRequestIds.current.add(messageId);
    markReadMutation.mutate(messageId);
  }, [markReadMutation.mutate]);

  const replyByEmail = async (message: InboxMessageDto) => {
    setReplyingToMessageId(message.id);
    setReplyNotice(null);
    try {
      const company = await getCompanyById(message.fromCompany.id);
      const contactEmail = company?.contactEmail?.trim();
      if (!contactEmail) {
        setReplyNotice("Công ty chưa có email liên hệ");
        return;
      }

      window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`;
    } catch {
      setReplyNotice("Không thể lấy email liên hệ của công ty");
    } finally {
      setReplyingToMessageId(null);
    }
  };

  const unreadMessages = messages.filter((message) => !message.isRead);
  const visibleMessages = useMemo(
    () => filter === "unread" ? messages.filter((message) => !message.isRead) : messages,
    [filter, messages],
  );

  useEffect(() => {
    if (!inboxQuery.isSuccess) return;
    if (keptSelectedReadId !== null && selectedMessageId === keptSelectedReadId) return;

    const selectedIsVisible = visibleMessages.some((message) => message.id === selectedMessageId);
    if (selectedIsVisible) return;

    if (!isDesktop) {
      if (selectedMessageId !== null) setSelectedMessageId(null);
      return;
    }

    const firstMessage = visibleMessages[0] ?? null;
    const nextSelectedId = firstMessage?.id ?? null;
    if (selectedMessageId !== nextSelectedId) setSelectedMessageId(nextSelectedId);
    if (firstMessage && !firstMessage.isRead) requestRead(firstMessage.id);
  }, [filter, inboxQuery.isSuccess, isDesktop, keptSelectedReadId, messages, requestRead, selectedMessageId, visibleMessages]);

  if (inboxQuery.isPending) {
    return <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}><Stack spacing={3}><Skeleton width={320} height={58} /><InboxLoading /></Stack></Container>;
  }
  if (inboxQuery.isError) {
    return <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}><Alert severity="error" action={<Button color="inherit" size="small" onClick={() => inboxQuery.refetch()}>Thử lại</Button>}>Không thể tải hộp thư. Vui lòng thử lại.</Alert></Container>;
  }

  const unreadCount = unreadMessages.length;
  if (messages.length === 0) {
    return <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}><InboxHeader unreadCount={unreadCount} /><InboxEmptyState /></Container>;
  }

  const selectedMessage = messages.find((message) => message.id === selectedMessageId) ?? null;
  const selectMessage = (message: InboxMessageDto) => {
    if (selectedMessageId === message.id) return;
    setKeptSelectedReadId(null);
    setSelectedMessageId(message.id);
    if (!message.isRead) requestRead(message.id);
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
        <InboxHeader unreadCount={unreadCount} />
        <Paper variant="outlined" sx={{ height: { xs: "auto", lg: "calc(100vh - 220px)" }, minHeight: 520, display: "grid", gridTemplateColumns: { xs: "1fr", lg: "360px minmax(0, 1fr)" }, overflow: "hidden" }}>
          <Box sx={{ minHeight: { xs: 340, lg: 0 }, display: "flex", flexDirection: "column", borderRight: { xs: 0, lg: "1px solid" }, borderRightColor: "divider", borderBottom: { xs: 1, lg: 0 }, borderBottomColor: "divider" }}>
            <Box sx={{ p: 1.5 }}><ToggleButtonGroup exclusive size="small" fullWidth value={filter} onChange={(_, value: "all" | "unread" | null) => { if (value) { setFilter(value); setSelectedMessageId(null); setKeptSelectedReadId(null); } }} aria-label="Lọc lời nhắn" sx={{ p: 0.5, borderRadius: 99, bgcolor: "action.hover", border: 0, "& .MuiToggleButtonGroup-grouped": { flex: 1, border: 0, borderRadius: "999px !important", mx: 0.25, textTransform: "none", color: "text.secondary" }, "& .Mui-selected": { bgcolor: `${alpha(theme.palette.primary.main, 0.1)} !important`, color: `${theme.palette.primary.main} !important`, fontWeight: 700 }, "& .Mui-selected:hover": { bgcolor: `${alpha(theme.palette.primary.main, 0.14)} !important` } }}>
              <ToggleButton value="all">Tất cả</ToggleButton>
              <ToggleButton value="unread"><Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>Chưa đọc<Chip size="small" label={unreadCount} sx={{ height: 20, minWidth: 20, bgcolor: filter === "unread" ? alpha(theme.palette.primary.main, 0.14) : alpha(theme.palette.text.primary, 0.08), color: filter === "unread" ? "primary.main" : "text.secondary", "& .MuiChip-label": { px: 0.75, fontSize: 11 } }} /></Stack></ToggleButton>
            </ToggleButtonGroup></Box>
            <Divider />
            <Box sx={{ overflowY: { xs: "visible", lg: "auto" }, flex: 1, display: "flex", flexDirection: "column" }}>
              {visibleMessages.length === 0 ? <Stack spacing={1} sx={{ flex: 1, minHeight: 220, px: 2, textAlign: "center", color: "text.secondary", alignItems: "center", justifyContent: "center" }}><MailGlyph sx={{ fontSize: 36, color: (t) => alpha(t.palette.primary.main, 0.45) }} /><Typography variant="body2">Không có lời nhắn chưa đọc.</Typography></Stack> : visibleMessages.map((message) => {
                const selected = selectedMessageId === message.id;
                return <ListItemButton key={message.id} selected={selected} onClick={() => selectMessage(message)} sx={{ display: "block", px: 2, py: 1.5, borderLeft: `3px solid ${selected ? theme.palette.primary.main : "transparent"}`, bgcolor: selected ? alpha(theme.palette.primary.main, 0.07) : !message.isRead ? alpha(theme.palette.primary.main, 0.035) : "transparent", borderBottom: 1, borderBottomColor: "divider", "&.Mui-selected": { bgcolor: alpha(theme.palette.primary.main, 0.07) }, "&:hover": { bgcolor: alpha(theme.palette.text.primary, 0.035) }, "&.Mui-selected:hover": { bgcolor: alpha(theme.palette.primary.main, 0.09) } }}>
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                    <Avatar src={message.fromCompany.logoUrl ?? undefined} sx={{ width: 40, height: 40, bgcolor: alpha(theme.palette.primary.main, 0.12), color: "primary.main", fontWeight: 700, fontSize: 15 }}>{message.fromCompany.companyName.trim().charAt(0).toUpperCase() || "?"}</Avatar>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                        <Typography variant="body2" noWrap sx={{ minWidth: 0, flex: 1, fontWeight: message.isRead ? 500 : 700 }}>{message.fromCompany.companyName}</Typography>
                        <Typography variant="caption" noWrap sx={{ flexShrink: 0, color: "text.secondary" }}>{formatRelativeDate(message.createdAt)}</Typography>
                        {!message.isRead && <Box aria-label="Chưa đọc" sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "primary.main", flexShrink: 0 }} />}
                      </Stack>
                      <Typography variant="body2" noWrap sx={{ fontWeight: message.isRead ? 400 : 600, mt: 0.35 }}>{message.subject}</Typography>
                      <Typography variant="caption" noWrap sx={{ display: "block", mt: 0.25, color: "text.secondary" }}>{message.content}</Typography>
                    </Box>
                  </Stack>
                </ListItemButton>;
              })}
            </Box>
          </Box>
          <Box sx={{ minWidth: 0, minHeight: { xs: 360, lg: 0 }, overflowY: { xs: "visible", lg: "auto" } }}>
            {selectedMessage ? (
              <Fade in key={selectedMessage.id} timeout={prefersReducedMotion ? 0 : 180}>
                <Box sx={{ height: "100%" }}><MessageDetail message={selectedMessage} replying={replyingToMessageId === selectedMessage.id} onReply={() => void replyByEmail(selectedMessage)} /></Box>
              </Fade>
            ) : (
              <Stack spacing={1.5} sx={{ height: "100%", minHeight: 360, p: 3, color: "text.secondary", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
                <Box sx={{ width: 72, height: 72, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: alpha(theme.palette.primary.main, 0.08), color: "primary.main" }}><MailGlyph sx={{ fontSize: 34 }} /></Box>
                <Typography variant="h6" sx={{ color: "text.primary" }}>Chọn một lời nhắn để đọc</Typography>
                <Typography variant="body2">Nội dung chi tiết sẽ hiển thị tại đây.</Typography>
              </Stack>
            )}
          </Box>
        </Paper>
        <Snackbar open={Boolean(replyNotice)} autoHideDuration={5000} onClose={() => setReplyNotice(null)} message={replyNotice} />
    </Container>
  );
}

function InboxHeader({ unreadCount }: { unreadCount: number }) {
  const theme = useTheme();
  return <Box sx={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", gap: 2, mb: 4 }}>
    <Box sx={{ display: "flex", alignItems: "center", gap: 2, minWidth: 0 }}>
      <Box sx={{ width: 48, height: 48, flexShrink: 0, borderRadius: 3, display: "grid", placeItems: "center", color: "primary.contrastText", background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})` }}><MailGlyph /></Box>
      <Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>Hộp thư</Typography>
          <Chip size="small" label={`${unreadCount} chưa đọc`} sx={{ bgcolor: alpha(theme.palette.primary.main, 0.1), color: "primary.main", fontWeight: 600 }} />
        </Box>
        <Typography variant="body2" sx={{ mt: 0.5, color: "text.secondary" }}>Lời nhắn từ các công ty về dự án của bạn.</Typography>
      </Box>
    </Box>
  </Box>;
}

function MessageDetail({ message, replying, onReply }: { message: InboxMessageDto; replying: boolean; onReply: () => void }) {
  const theme = useTheme();
  return <Stack sx={{ minHeight: "100%", height: "100%", p: { xs: 2.5, md: 3.5 } }}>
    <Stack direction="row" spacing={2} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
      <Typography variant="h5" component="h2" sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>{message.subject}</Typography>
    </Stack>
    <Stack direction="row" spacing={1.5} sx={{ mt: 2, alignItems: "center" }}>
      <Avatar src={message.fromCompany.logoUrl ?? undefined} sx={{ width: 48, height: 48, bgcolor: alpha(theme.palette.primary.main, 0.12), color: "primary.main", fontWeight: 700 }}>{message.fromCompany.companyName.trim().charAt(0).toUpperCase() || "?"}</Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body1" sx={{ fontWeight: 700 }} noWrap>{message.fromCompany.companyName}</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>{formatFullDate(message.createdAt)}</Typography>
      </Box>
    </Stack>
    {message.projectTitle && <Chip icon={<FolderGlyph />} size="small" variant="outlined" label={message.projectTitle} sx={{ alignSelf: "flex-start", mt: 2, maxWidth: "100%", "& .MuiChip-label": { overflow: "hidden", textOverflow: "ellipsis" } }} />}
    <Divider sx={{ my: 2.5 }} />
    <Box sx={{ flex: 1, p: { xs: 2, md: 2.5 }, borderRadius: 3, bgcolor: alpha(theme.palette.text.primary, 0.035), overflowY: "auto" }}>
      <Typography variant="body1" sx={{ whiteSpace: "pre-wrap", lineHeight: 1.85, overflowWrap: "anywhere" }}>{message.content}</Typography>
    </Box>
    <Stack spacing={1.25} sx={{ pt: 2 }}>
      <Typography variant="caption" sx={{ color: "text.secondary" }}>Bạn có thể trả lời qua email hoặc xem hồ sơ công ty.</Typography>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        <Button component={RouterLink} to={`/companies/${encodeURIComponent(message.fromCompany.id)}`} variant="contained" startIcon={<CompanyProfileGlyph />}>Xem hồ sơ công ty</Button>
        <Button variant="outlined" startIcon={replying ? <CircularProgress size={16} /> : <ReplyGlyph />} disabled={replying} onClick={onReply}>
          {replying ? "Đang tải..." : "Trả lời qua email"}
        </Button>
      </Stack>
    </Stack>
  </Stack>;
}
