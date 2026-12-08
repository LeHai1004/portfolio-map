import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { alpha, useTheme } from "@mui/material/styles";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  ListItemButton,
  Paper,
  Skeleton,
  Stack,
  SvgIcon,
  Typography,
} from "@mui/material";
import { getSentContacts, type ContactDto } from "../../api/contactsApi";

function OutboxIcon() {
  return <SvgIcon aria-hidden="true"><path d="M20 8h-5.2l-1.4 2h-2.8L9.2 8H4v10h16V8ZM4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm6 8h4v2h-4z" /></SvgIcon>;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeStyle: "short" }).format(new Date(value));
}

function SentPageSkeleton() {
  return (
    <Paper variant="outlined" sx={{ minHeight: 520, p: 2, display: "grid", gridTemplateColumns: { xs: "1fr", lg: "360px minmax(0, 1fr)" }, gap: 2 }}>
      <Stack spacing={1.5}>{[0, 1, 2, 3].map((item) => <Paper key={item} variant="outlined" sx={{ p: 2 }}><Skeleton width="50%" /><Skeleton width="80%" /><Skeleton width="40%" /></Paper>)}</Stack>
      <Paper variant="outlined" sx={{ p: 3 }}><Skeleton width="58%" height={38} /><Skeleton width="32%" /><Divider sx={{ my: 3 }} /><Skeleton width="100%" /><Skeleton width="92%" /><Skeleton width="80%" /></Paper>
    </Paper>
  );
}

function SentMessageDetail({ message }: { message: ContactDto }) {
  const theme = useTheme();
  return (
    <Stack spacing={2} sx={{ minHeight: "100%", p: { xs: 2.5, md: 3.5 } }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap" }}>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>{message.subject}</Typography>
        <Chip size="small" label={message.isRead ? "Đã đọc" : "Chưa đọc"} sx={{ bgcolor: alpha(message.isRead ? theme.palette.success.main : theme.palette.primary.main, 0.1), color: message.isRead ? "success.dark" : "primary.main", fontWeight: 600 }} />
      </Stack>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
        <Avatar sx={{ width: 48, height: 48, bgcolor: alpha(theme.palette.primary.main, 0.12), color: "primary.main", fontWeight: 700 }}>{message.toName.trim().charAt(0).toUpperCase() || "?"}</Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body1" sx={{ fontWeight: 700 }}>{message.toName}</Typography>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>Người nhận · {formatDate(message.createdAt)}</Typography>
        </Box>
      </Stack>
      {message.projectTitle && <Chip icon={<SvgIcon aria-hidden="true"><path d="M10 4H2v16h20V6H12l-2-2zm10 14H4V8h16v10z" /></SvgIcon>} size="small" variant="outlined" label={message.projectTitle} sx={{ alignSelf: "flex-start", maxWidth: "100%", "& .MuiChip-label": { overflow: "hidden", textOverflow: "ellipsis" } }} />}
      <Divider />
      <Box sx={{ flex: 1, p: { xs: 2, md: 2.5 }, borderRadius: 3, bgcolor: alpha(theme.palette.text.primary, 0.035), overflowWrap: "anywhere" }}>
        <Typography variant="body1" sx={{ whiteSpace: "pre-wrap", lineHeight: 1.85 }}>{message.content}</Typography>
      </Box>
    </Stack>
  );
}

export default function SentPage() {
  const theme = useTheme();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const query = useQuery({ queryKey: ["contacts", "sent"], queryFn: () => getSentContacts(1, 50) });

  if (query.isPending) {
    return <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}><Stack spacing={3}><Skeleton width={300} height={52} /><SentPageSkeleton /></Stack></Container>;
  }
  if (query.isError) {
    return <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}><Alert severity="error" action={<Button color="inherit" size="small" onClick={() => query.refetch()}>Thử lại</Button>}>Không thể tải thư đã gửi.</Alert></Container>;
  }

  const messages = query.data.items;
  const selectedMessage = messages.find((message) => message.id === selectedId) ?? messages[0] ?? null;
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
        <Box sx={{ width: 48, height: 48, flexShrink: 0, borderRadius: 3, display: "grid", placeItems: "center", color: "primary.contrastText", background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})` }}><OutboxIcon /></Box>
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", flexWrap: "wrap" }}>
            <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>Thư đã gửi</Typography>
            <Chip size="small" label={`${query.data.totalItems} thư`} sx={{ bgcolor: alpha(theme.palette.primary.main, 0.1), color: "primary.main", fontWeight: 600 }} />
          </Stack>
          <Typography variant="body2" sx={{ mt: 0.5, color: "text.secondary" }}>Các lời nhắn bạn đã gửi cho sinh viên.</Typography>
        </Box>
      </Box>

      {messages.length === 0 ? (
        <Paper variant="outlined" sx={{ minHeight: 400, py: 7, px: 2, display: "grid", placeItems: "center", textAlign: "center", borderRadius: 3 }}>
          <Stack spacing={1.25} sx={{ alignItems: "center" }}>
            <Avatar sx={{ width: 64, height: 64, bgcolor: alpha(theme.palette.primary.main, 0.1), color: "primary.main" }}><OutboxIcon /></Avatar>
            <Typography variant="h6">Chưa có thư đã gửi</Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>Thư liên hệ sinh viên sẽ xuất hiện tại đây.</Typography>
          </Stack>
        </Paper>
      ) : (
        <Paper variant="outlined" sx={{ height: { xs: "auto", lg: "calc(100vh - 220px)" }, minHeight: 520, display: "grid", gridTemplateColumns: { xs: "1fr", lg: "360px minmax(0, 1fr)" }, overflow: "hidden" }}>
          <Box sx={{ minHeight: { xs: 280, lg: 0 }, overflowY: { xs: "visible", lg: "auto" }, borderRight: { xs: 0, lg: 1 }, borderRightColor: "divider", borderBottom: { xs: 1, lg: 0 }, borderBottomColor: "divider" }}>
            {messages.map((message) => {
              const selected = message.id === selectedMessage?.id;
              return (
                <ListItemButton key={message.id} selected={selected} onClick={() => setSelectedId(message.id)} sx={{ display: "block", px: 2, py: 1.5, borderLeft: `3px solid ${selected ? theme.palette.primary.main : "transparent"}`, borderBottom: 1, borderBottomColor: "divider", bgcolor: selected ? alpha(theme.palette.primary.main, 0.07) : "transparent", "&.Mui-selected": { bgcolor: alpha(theme.palette.primary.main, 0.07) }, "&:hover": { bgcolor: alpha(theme.palette.primary.main, 0.04) } }}>
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                    <Avatar sx={{ width: 40, height: 40, bgcolor: alpha(theme.palette.primary.main, 0.12), color: "primary.main", fontWeight: 700 }}>{message.toName.trim().charAt(0).toUpperCase() || "?"}</Avatar>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
                        <Typography variant="body2" noWrap sx={{ minWidth: 0, flex: 1, fontWeight: 600 }}>{message.toName}</Typography>
                        <Chip size="small" label={message.isRead ? "Đã đọc" : "Chưa đọc"} sx={{ height: 22, fontSize: 11, bgcolor: alpha(message.isRead ? theme.palette.success.main : theme.palette.primary.main, 0.1), color: message.isRead ? "success.dark" : "primary.main" }} />
                      </Stack>
                      <Typography variant="body2" noWrap sx={{ mt: 0.35, fontWeight: 600 }}>{message.subject}</Typography>
                      <Typography variant="caption" noWrap sx={{ display: "block", mt: 0.25, color: "text.secondary" }}>{formatDate(message.createdAt)}</Typography>
                    </Box>
                  </Stack>
                </ListItemButton>
              );
            })}
          </Box>
          <Box sx={{ minWidth: 0, overflowY: { xs: "visible", lg: "auto" } }}>
            {selectedMessage && <SentMessageDetail message={selectedMessage} />}
          </Box>
        </Paper>
      )}
    </Container>
  );
}
