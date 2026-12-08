import { createTheme, alpha } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    primary: { main: "#4F46E5" },
    secondary: { main: "#06B6D4" },
    background: { default: "#F8FAFC", paper: "#FFFFFF" },
    text: { primary: "#0F172A", secondary: "#475569" },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h4: { fontWeight: 700 },
    h6: { fontWeight: 600 },
    body2: { lineHeight: 1.55 },
  },
  components: {
    MuiPaper: {
      styleOverrides: { root: ({ theme }) => ({ border: `1px solid ${theme.palette.divider}`, boxShadow: theme.shadows[1] }) },
    },
    MuiCard: {
      styleOverrides: { root: ({ theme }) => ({ border: `1px solid ${theme.palette.divider}`, boxShadow: theme.shadows[1] }) },
    },
    MuiTextField: { defaultProps: { size: "medium" } },
    MuiButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 10,
          textTransform: "none",
          fontWeight: 600,
          transition: "transform 180ms ease, opacity 180ms ease",
          "&:active": { transform: "scale(0.98)" },
          "&.Mui-disabled.MuiButton-containedPrimary": {
            color: theme.palette.primary.contrastText,
            backgroundColor: alpha(theme.palette.primary.main, 0.55),
          },
          "@media (prefers-reduced-motion: reduce)": { transition: "none" },
        }),
      },
      variants: [
        {
          props: { variant: "contained", color: "primary" },
          style: ({ theme }) => ({ background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)` }),
        },
      ],
    },
  },
});
