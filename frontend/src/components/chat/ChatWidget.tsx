import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { isAxiosError } from "axios";
import { useMutation } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Fab,
  IconButton,
  Paper,
  Stack,
  SvgIcon,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { Link as RouterLink } from "react-router-dom";
import {
  sendChat,
  type AiChatHistoryItem,
  type AiChatResponse,
} from "../../api/aiApi";
import { useAuth } from "../../features/auth/authContextStore";

type ChatMessage = AiChatHistoryItem & {
  recommendations?: AiChatResponse["recommendations"];
  projects?: { id: number; title: string; type: string }[];
};

type ChatRequestPayload = {
  message: string;
  history: AiChatHistoryItem[];
};

type ChatMutationInput = ChatRequestPayload & {
  signal: AbortSignal;
};

type StoredChatState = {
  messages: ChatMessage[];
  isOpen: boolean;
};

const maxStoredMessages = 50;

function loadStoredChatState(userId: string | null): StoredChatState {
  try {
    const storage = userId ? localStorage : sessionStorage;
    const key = userId ? `pm-chat-${userId}` : "pm-chat-guest";
    const storedValue = storage.getItem(key);
    return storedValue
      ? parseStoredChatState(storedValue) ?? { messages: [], isOpen: false }
      : { messages: [], isOpen: false };
  } catch {
    return { messages: [], isOpen: false };
  }
}

const suggestedQuestions = [
  "Gợi ý cho tôi vài dự án mobile dùng Kotlin",
  "Có dự án AI nào dành cho người mới không?",
  "Tìm dự án web về giáo dục",
];

const studentSuggestedQuestions = [
  "Gợi ý dự án giống dự án của tôi",
  "Dự án của tôi có gì nổi bật?",
  "Tìm dự án web về giáo dục",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStoredProject(
  value: unknown,
): value is NonNullable<ChatMessage["projects"]>[number] {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.title === "string" &&
    typeof value.type === "string"
  );
}

function isStoredRecommendation(
  value: unknown,
): value is NonNullable<ChatMessage["recommendations"]>[number] {
  return (
    isRecord(value) &&
    typeof value.projectId === "number" &&
    Number.isInteger(value.projectId) &&
    typeof value.title === "string" &&
    typeof value.type === "string" &&
    typeof value.reason === "string"
  );
}

function isStoredMessage(value: unknown): value is ChatMessage {
  if (
    !isRecord(value) ||
    (value.role !== "user" && value.role !== "assistant") ||
    typeof value.content !== "string"
  ) {
    return false;
  }

  if (value.role === "user") {
    return value.projects === undefined && value.recommendations === undefined;
  }

  return (
    (value.projects === undefined ||
      (Array.isArray(value.projects) && value.projects.every(isStoredProject))) &&
    (value.recommendations === undefined ||
      (Array.isArray(value.recommendations) &&
        value.recommendations.every(isStoredRecommendation)))
  );
}

function parseStoredChatState(serialized: string): StoredChatState | null {
  try {
    const parsed: unknown = JSON.parse(serialized);
    if (
      !isRecord(parsed) ||
      !Array.isArray(parsed.messages) ||
      typeof parsed.isOpen !== "boolean"
    ) {
      return null;
    }

    const storedMessages: unknown[] = parsed.messages;
    return {
      messages: storedMessages
        .filter(isStoredMessage)
        .slice(-maxStoredMessages),
      isOpen: parsed.isOpen,
    };
  } catch {
    return null;
  }
}

function getErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (error.response?.status === 401) {
      return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
    }

    if (!error.response) {
      return "Không kết nối được đến trợ lý. Hãy kiểm tra mạng rồi thử lại.";
    }
  }

  return "Trợ lý chưa thể trả lời lúc này. Bạn hãy thử lại sau.";
}

function ChatBubbleIcon() {
  return (
    <SvgIcon>
      <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z" />
    </SvgIcon>
  );
}

function CloseIcon() {
  return (
    <SvgIcon>
      <path d="m19 6.41-1.41-1.41L12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
    </SvgIcon>
  );
}

function SendIcon() {
  return (
    <SvgIcon>
      <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
    </SvgIcon>
  );
}

function DeleteOutlineIcon() {
  return <SvgIcon fontSize="small"><path d="M6 7h12l-1 14H7zm3-4h6l1 2h4v2H4V5h4z" /></SvgIcon>;
}

function SparkleIcon() {
  return <SvgIcon aria-hidden="true"><path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Zm7 12 .9 3.1L23 18l-3.1.9L19 22l-.9-3.1L15 18l3.1-.9L19 14Z"/></SvgIcon>;
}

function SmartToyIcon() {
  return <SvgIcon aria-hidden="true"><path d="M12 2a2 2 0 0 0-1 3.73V7H6a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-8a3 3 0 0 0-3-3h-5V5.73A2 2 0 0 0 12 2Zm-6 7h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Zm2 3v3h2v-3H8Zm6 0v3h2v-3h-2Z"/></SvgIcon>;
}

export default function ChatWidget() {
  const { user } = useAuth();
  const userId = user?.id == null ? null : String(user.id);
  return (
    <ChatWidgetConversation
      key={userId ?? "guest"}
      userId={userId}
      userRole={user?.role ?? null}
    />
  );
}

function ChatWidgetConversation({
  userId,
  userRole,
}: {
  userId: string | null;
  userRole: string | null;
}) {
  const theme = useTheme();
  const [storedState] = useState(() => loadStoredChatState(userId));
  const [isOpen, setIsOpen] = useState(storedState.isOpen);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(storedState.messages);
  const [completedMessages, setCompletedMessages] = useState<ChatMessage[]>(storedState.messages);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryPayload, setRetryPayload] = useState<ChatRequestPayload | null>(
    null,
  );
  const messagesRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const activeRequestRef = useRef<AbortController | null>(null);

  const chatMutation = useMutation({
    mutationFn: ({ message, history, signal }: ChatMutationInput) =>
      sendChat(message, history, signal),
  });
  const { mutateAsync } = chatMutation;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      activeRequestRef.current?.abort();
      activeRequestRef.current = null;
    };
  }, []);

  useEffect(() => {
    try {
      const storage = userId ? localStorage : sessionStorage;
      const key = userId ? `pm-chat-${userId}` : "pm-chat-guest";
      storage.setItem(key, JSON.stringify({
        messages: completedMessages.slice(-maxStoredMessages),
        isOpen,
      }));
    } catch {
      // Storage may be unavailable in restricted browser contexts.
    }
  }, [completedMessages, isOpen, userId]);

  useEffect(() => {
    const messagesElement = messagesRef.current;
    if (messagesElement) {
      messagesElement.scrollTop = messagesElement.scrollHeight;
    }
  }, [messages, chatMutation.isPending, errorMessage, isOpen]);

  const requestReply = useCallback(
    async (payload: ChatRequestPayload) => {
      const controller = new AbortController();
      activeRequestRef.current = controller;
      setErrorMessage(null);

      try {
        const response = await mutateAsync({
          ...payload,
          signal: controller.signal,
        });
        if (
          !mountedRef.current ||
          activeRequestRef.current !== controller
        ) {
          return;
        }

        const assistantMessage: ChatMessage = {
          role: "assistant",
          content: response.reply,
          recommendations: response.recommendations,
        };
        setMessages((currentMessages) => [
          ...currentMessages,
          assistantMessage,
        ]);
        setCompletedMessages((currentMessages) => {
          const nextMessages: ChatMessage[] = [
            ...currentMessages,
            { role: "user", content: payload.message },
            assistantMessage,
          ];
          return nextMessages.slice(-maxStoredMessages);
        });
        setRetryPayload(null);
      } catch (error: unknown) {
        if (
          !mountedRef.current ||
          activeRequestRef.current !== controller ||
          controller.signal.aborted
        ) {
          return;
        }

        setErrorMessage(getErrorMessage(error));
        setRetryPayload(payload);
      } finally {
        if (
          mountedRef.current &&
          activeRequestRef.current === controller
        ) {
          activeRequestRef.current = null;
        }
      }
    },
    [mutateAsync],
  );

  const sendMessage = useCallback(
    (value: string) => {
      const message = value.trim();
      if (!message || activeRequestRef.current) {
        return;
      }

      const payload: ChatRequestPayload = {
        message,
        history: messages.slice(-6).map(({ role, content }) => ({
          role,
          content: content.slice(0, 2000),
        })),
      };

      setMessages((currentMessages) => [
        ...currentMessages,
        { role: "user", content: message },
      ]);
      setInput("");
      void requestReply(payload);
    },
    [messages, requestReply],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendMessage(input);
  };

  return (
    <>
      <Tooltip title="Trợ lý gợi ý dự án" placement="left">
        <Fab
          color="primary"
          aria-label={isOpen ? "Đóng khung chatbot" : "Mở khung chatbot"}
          aria-expanded={isOpen}
          aria-hidden={isOpen}
          onClick={() => setIsOpen((open) => !open)}
          sx={{
            position: "fixed",
            right: { xs: 16, sm: 24 },
            bottom: { xs: 16, sm: 24 },
            zIndex: theme.zIndex.modal,
            background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
            boxShadow: `0 8px 24px ${alpha(theme.palette.primary.main, 0.32)}`,
            opacity: isOpen ? 0 : 1,
            transform: isOpen ? "scale(0.65)" : "scale(1)",
            pointerEvents: isOpen ? "none" : "auto",
            transition: "transform 180ms ease, opacity 180ms ease",
            "&:hover": { background: `linear-gradient(135deg, ${theme.palette.primary.dark}, ${theme.palette.secondary.dark})`, transform: "translateY(-3px)" },
            "&::before": { content: '""', position: "absolute", inset: -7, borderRadius: "50%", border: `2px solid ${alpha(theme.palette.secondary.main, 0.5)}`, opacity: isOpen ? 0 : 1, animation: isOpen ? "none" : "chatHalo 2.2s ease-out infinite" },
            "@keyframes chatHalo": { "0%": { transform: "scale(.82)", opacity: 0.75 }, "100%": { transform: "scale(1.3)", opacity: 0 } },
            "@media (prefers-reduced-motion: reduce)": { transition: "none", "&::before": { animation: "none" } },
          }}
        >
          <Box sx={{ display: "grid", placeItems: "center", transition: "transform 180ms ease", transform: isOpen ? "rotate(90deg)" : "rotate(0deg)", "@media (prefers-reduced-motion: reduce)": { transition: "none" } }}>{isOpen ? <CloseIcon /> : <ChatBubbleIcon />}</Box>
        </Fab>
      </Tooltip>

      <Paper
        role="dialog"
        aria-label="Trợ lý gợi ý dự án"
        aria-hidden={!isOpen}
        sx={{
          position: "fixed",
          right: { xs: 0, sm: 24 },
          bottom: { xs: 0, sm: 24 },
          zIndex: theme.zIndex.modal,
          display: "flex",
          flexDirection: "column",
          width: { xs: "100vw", sm: 360 },
          height: { xs: "100dvh", sm: "min(520px, 70vh)" },
          maxHeight: { xs: "100dvh", sm: "70vh" },
          overflow: "hidden",
          border: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
          color: "text.primary",
          boxShadow: 8,
          opacity: isOpen ? 1 : 0,
          transform: isOpen
            ? "translateY(0) scale(1)"
            : "translate(12px, 12px) scale(0.92)",
          transformOrigin: "bottom right",
          visibility: isOpen ? "visible" : "hidden",
          transition: isOpen
            ? theme.transitions.create(["transform", "opacity"], {
                duration: 160,
              })
            : `${theme.transitions.create(["transform", "opacity"], {
                duration: 160,
              })}, visibility 0s linear 160ms`,
          "@media (prefers-reduced-motion: reduce)": {
            transition: "none",
          },
          "@media (min-width:0px) and (max-width:599.95px)": { borderRadius: 0 },
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: 1.75,
            py: 1,
            color: "primary.contrastText",
            background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
            <Box sx={{ width: 36, height: 36, flexShrink: 0, borderRadius: "50%", bgcolor: alpha(theme.palette.common.white, 0.2), display: "grid", placeItems: "center", border: `1px solid ${alpha(theme.palette.common.white, 0.35)}` }}><SmartToyIcon /></Box>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.25 }}>Trợ lý Portfolio Map</Typography>
              <Typography variant="caption" sx={{ display: "flex", alignItems: "center", gap: 0.65, color: alpha(theme.palette.common.white, 0.88) }}><Box component="span" sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "success.light" }} />Đang trực tuyến</Typography>
            </Box>
          </Box>
          <Box sx={{ display: "flex", alignItems: "center" }}>
            <Tooltip title="Xóa cuộc trò chuyện">
              <IconButton
                aria-label="Xóa cuộc trò chuyện"
                onClick={() => {
                  activeRequestRef.current?.abort();
                  activeRequestRef.current = null;
                  setMessages([]);
                  setCompletedMessages([]);
                  setErrorMessage(null);
                  setRetryPayload(null);
                }}
                size="small"
                sx={{ color: "common.white", bgcolor: alpha(theme.palette.common.white, 0.12), mr: 0.5, "&:hover": { bgcolor: alpha(theme.palette.common.white, 0.24) } }}
              >
                <DeleteOutlineIcon />
              </IconButton>
            </Tooltip>
            <IconButton
              aria-label="Đóng khung chatbot"
              onClick={() => setIsOpen(false)}
              size="small"
              sx={{ color: "common.white", bgcolor: alpha(theme.palette.common.white, 0.12), "&:hover": { bgcolor: alpha(theme.palette.common.white, 0.24) } }}
            >
              <CloseIcon />
            </IconButton>
          </Box>
        </Box>

        <Box
          ref={messagesRef}
          role="log"
          aria-live="polite"
          sx={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            p: 2,
            background: `linear-gradient(180deg, ${alpha(theme.palette.primary.main, 0.035)}, ${theme.palette.background.paper} 35%)`,
          }}
        >
          {messages.length === 0 ? (
            <Stack spacing={1.5}>
              <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1 }}><Box sx={{ mt: 0.2, color: "primary.main" }}><SmartToyIcon /></Box><Paper elevation={0} sx={{ p: 1.5, borderRadius: "4px 16px 16px 16px", bgcolor: "background.default" }}><Typography variant="body2">
                Xin chào! Hãy cho tôi biết bạn đang tìm loại dự án nào.
              </Typography></Paper></Box>
              <Stack spacing={0.9} sx={{ pl: 4, alignItems: "flex-start" }}>
                {(userRole === "Student" ? studentSuggestedQuestions : suggestedQuestions).map((question) => (
                  <Button
                    key={question}
                    variant="outlined"
                    size="small"
                    disabled={chatMutation.isPending}
                    onClick={() => sendMessage(question)}
                    startIcon={<SparkleIcon />}
                    sx={{ width: "fit-content", maxWidth: "100%", justifyContent: "flex-start", textAlign: "left", borderRadius: 99, fontSize: "13px", lineHeight: 1.4, py: 0.45, px: 1.25, borderColor: alpha(theme.palette.primary.main, 0.2), "&:hover": { bgcolor: alpha(theme.palette.primary.main, 0.08), borderColor: "primary.main" } }}
                  >
                    {question}
                  </Button>
                ))}
              </Stack>
            </Stack>
          ) : (
            <Stack spacing={1.5}>
              {messages.map((message, index) => {
                const isUserMessage = message.role === "user";
                return (
                    <Box
                    key={`${message.role}-${index}`}
                    sx={{
                      display: "flex",
                      justifyContent: isUserMessage ? "flex-end" : "flex-start",
                        alignItems: "flex-end",
                        gap: 0.75,
                    }}
                  >
                    {!isUserMessage && <Box sx={{ color: "primary.main", mb: 0.5 }}><SmartToyIcon /></Box>}
                    <Box
                      sx={{
                        maxWidth: "90%",
                        px: 1.5,
                        py: 1,
                        borderRadius: isUserMessage ? "16px 16px 4px 16px" : "4px 16px 16px 16px",
                        background: isUserMessage ? `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})` : theme.palette.action.hover,
                        color: isUserMessage
                          ? "primary.contrastText"
                          : "text.primary",
                      }}
                    >
                      <Typography
                        variant="body2"
                        sx={{
                          whiteSpace: "pre-wrap",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {message.content.replace(/\*\*/g, "")}
                      </Typography>
                      {!isUserMessage && (message.recommendations?.length || message.projects?.length) ? (
                        <Stack
                          spacing={0.75}
                          sx={{ mt: 1 }}
                        >
                          {(message.recommendations?.length
                            ? message.recommendations.map((item) => ({
                                id: item.projectId,
                                title: item.title,
                                type: item.type,
                                reason: item.reason,
                              }))
                            : (message.projects ?? []).map((project) => ({
                                id: project.id,
                                title: project.title,
                                type: project.type,
                                reason: "",
                              }))).map((project) => (
                            <Paper
                              key={project.id}
                              component={RouterLink}
                              to={`/projects/${project.id}`}
                              sx={{
                                display: "block",
                                p: 1,
                                border: 1,
                                borderColor: "divider",
                                borderRadius: 2,
                                color: "text.primary",
                                textDecoration: "none",
                                "&:hover": { borderColor: "primary.main", bgcolor: "action.hover" },
                              }}
                            >
                              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                                <SvgIcon aria-hidden="true" sx={{ fontSize: 17, color: "primary.main" }}>
                                  <path d="M12 2a6 6 0 0 0-6 6c0 4.5 6 14 6 14s6-9.5 6-14a6 6 0 0 0-6-6Zm0 8.5A2.5 2.5 0 1 1 12 5a2.5 2.5 0 0 1 0 5.5Z" />
                                </SvgIcon>
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                  {project.title} · {project.type}
                                </Typography>
                              </Stack>
                              {project.reason && (
                                <Typography variant="caption" sx={{ display: "block", mt: 0.35, color: "text.secondary" }}>
                                  {project.reason}
                                </Typography>
                              )}
                            </Paper>
                          ))}
                        </Stack>
                      ) : null}
                    </Box>
                  </Box>
                );
              })}
            </Stack>
          )}

          {chatMutation.isPending && (
            <Stack
              direction="row"
              spacing={1}
              sx={{ mt: 1.5, alignItems: "center" }}
            >
              <Box aria-label="Đang trả lời" role="status" sx={{ display: "flex", gap: 0.5, p: 1.25, borderRadius: 3, bgcolor: "action.hover" }}>{[0, 1, 2].map((dot) => <Box key={dot} sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "primary.main", animation: "typingDot 900ms ease-in-out infinite", animationDelay: `${dot * 140}ms`, "@keyframes typingDot": { "0%, 60%, 100%": { transform: "translateY(0)" }, "30%": { transform: "translateY(-5px)" } }, "@media (prefers-reduced-motion: reduce)": { animation: "none" } }} />)}</Box>
            </Stack>
          )}
        </Box>

        {errorMessage && retryPayload && (
          <Alert
            severity="error"
            action={
              <Button
                color="inherit"
                size="small"
                disabled={chatMutation.isPending}
                onClick={() => void requestReply(retryPayload)}
              >
                Thử lại
              </Button>
            }
            sx={{ mx: 1.5, mb: 1 }}
          >
            {errorMessage}
          </Alert>
        )}

        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            p: 1.5,
            borderTop: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
          }}
        >
          <TextField
            fullWidth
            multiline
            minRows={1}
            maxRows={4}
            size="small"
            label="Tin nhắn"
            value={input}
            disabled={chatMutation.isPending}
            onChange={(event) => setInput(event.target.value.slice(0, 500))}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                sendMessage(input);
              }
            }}
            slotProps={{ htmlInput: { maxLength: 500 }, input: { endAdornment: <IconButton type="submit" aria-label="Gửi tin nhắn" disabled={chatMutation.isPending || !input.trim()} sx={{ width: 36, height: 36, color: "primary.contrastText", background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`, "&:hover": { background: `linear-gradient(135deg, ${theme.palette.primary.dark}, ${theme.palette.secondary.dark})` }, "&.Mui-disabled": { color: alpha(theme.palette.text.primary, 0.45), bgcolor: alpha(theme.palette.primary.main, 0.1), background: alpha(theme.palette.primary.main, 0.1) } }}><SendIcon /></IconButton> }}}
            sx={{ "& .MuiOutlinedInput-root": { borderRadius: 4, pr: 0.5 }, "& .MuiInputBase-inputMultiline": { fontSize: theme.typography.body1.fontSize }, "& .MuiFormHelperText-root": { textAlign: "right", mr: 0, mt: 0.5, color: input.length >= 450 ? "warning.main" : "text.secondary" } }}
            helperText={`${input.length}/500`}
          />
        </Box>
      </Paper>
    </>
  );
}
