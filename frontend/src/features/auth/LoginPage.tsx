import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Link as MuiLink,
  Paper,
  TextField,
  Typography,
  SvgIcon,
} from "@mui/material";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "./authContextStore";
import { getAuthApiError, type LoginRequest } from "./authApi";

type LoginFormValues = LoginRequest;

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, authError } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ defaultValues: { email: "", password: "" } });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login({ ...values, email: values.email.trim() });
      navigate("/", { replace: true });
    } catch (error: unknown) {
      const apiError = getAuthApiError(error);
      let hasFieldErrors = false;

      for (const [field, messages] of Object.entries(apiError.errors)) {
        const fieldError = { type: "server", message: messages.join(" ") };
        switch (field.toLowerCase()) {
          case "email":
            setError("email", fieldError);
            hasFieldErrors = true;
            break;
          case "password":
            setError("password", fieldError);
            hasFieldErrors = true;
            break;
        }
      }

      if (!hasFieldErrors) {
        setServerError(apiError.message);
      }
    }
  };

  return (
    <Box sx={(theme) => ({ minHeight: "100%", display: "grid", placeItems: "center", px: 2, py: 4, background: `linear-gradient(135deg, ${theme.palette.primary.main}0D, ${theme.palette.secondary.main}0D)` })}>
      <Paper sx={{ width: "100%", maxWidth: 480, p: { xs: 3, sm: 4 } }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1, mb: 2 }}>
          <SvgIcon color="primary"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" /></SvgIcon>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Portfolio Map</Typography>
        </Box>
        <Typography variant="h5" component="h1" gutterBottom>
          Đăng nhập
        </Typography>
        <Typography sx={{ mb: 3, color: "text.secondary" }}>
          Tiếp tục khám phá các dự án trên bản đồ
        </Typography>
        <Box
          component="form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          sx={{ display: "grid", gap: 2 }}
        >
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            {...register("email", {
              required: "Email là bắt buộc.",
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: "Email không hợp lệ.",
              },
            })}
            error={Boolean(errors.email)}
            helperText={errors.email?.message}
          />
          <TextField
            label="Mật khẩu"
            type="password"
            autoComplete="current-password"
            {...register("password", {
              required: "Mật khẩu là bắt buộc.",
              minLength: {
                value: 8,
                message: "Mật khẩu phải có ít nhất 8 ký tự.",
              },
            })}
            error={Boolean(errors.password)}
            helperText={errors.password?.message}
          />
          {authError && <Alert severity="warning">{authError}</Alert>}
          {serverError && <Alert severity="error">{serverError}</Alert>}
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"}
          </Button>
        </Box>
        <Typography sx={{ mt: 2, color: "text.secondary" }}>
          Chưa có tài khoản?{" "}
          <MuiLink component={Link} to="/register">
            Đăng ký
          </MuiLink>
        </Typography>
      </Paper>
    </Box>
  );
}
