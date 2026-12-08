import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Container,
  Paper,
  Skeleton,
  Stack,
  SvgIcon,
  Typography,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { Link as RouterLink, useParams } from "react-router-dom";
import { getCompanyById } from "../../api/companiesApi";

function CompanyProfileSkeleton() {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, sm: 5 } }}>
      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <Skeleton variant="rectangular" height={140} />
        <Stack spacing={2} sx={{ p: { xs: 2, sm: 4 } }}>
          <Skeleton variant="circular" width={88} height={88} />
          <Skeleton width="55%" height={42} />
          <Skeleton width="40%" />
          <Skeleton variant="rounded" height={110} />
        </Stack>
      </Paper>
    </Container>
  );
}

function CompanyIcon() {
  return (
    <SvgIcon sx={{ fontSize: 44 }} aria-hidden="true">
      <path d="M12 3 2 8v2h20V8L12 3ZM4 12h3v7H4v-7Zm6 0h4v7h-4v-7Zm7 0h3v7h-3v-7ZM2 21h20v-2H2v2Z" />
    </SvgIcon>
  );
}

function LocationOnIcon() {
  return <SvgIcon fontSize="small" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" /></SvgIcon>;
}

function EmailIcon() {
  return <SvgIcon fontSize="small" aria-hidden="true"><path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z" /></SvgIcon>;
}

function OpenInNewIcon() {
  return <SvgIcon fontSize="small" aria-hidden="true"><path d="M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2v7ZM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7Z" /></SvgIcon>;
}

export default function CompanyProfilePage() {
  const { id } = useParams();
  const theme = useTheme();
  const query = useQuery({
    queryKey: ["company-profile", id],
    queryFn: () => {
      if (!id) {
        throw new Error("Thiếu mã công ty.");
      }
      return getCompanyById(id);
    },
    enabled: Boolean(id),
  });

  if (query.isPending) {
    return <CompanyProfileSkeleton />;
  }

  if (query.isError) {
    return (
      <Container maxWidth="md" sx={{ py: { xs: 3, sm: 5 } }}>
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => query.refetch()}>
              Thử lại
            </Button>
          }
        >
          Không thể tải hồ sơ công ty. Vui lòng thử lại.
        </Alert>
      </Container>
    );
  }

  const company = query.data;
  if (!company) {
    return (
      <Container maxWidth="md" sx={{ py: { xs: 3, sm: 5 } }}>
        <Alert
          severity="info"
          action={
            <Button component={RouterLink} to="/" color="inherit" size="small">
              Về bản đồ
            </Button>
          }
        >
          Không tìm thấy công ty.
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, sm: 5 } }}>
      <Paper
        variant="outlined"
        sx={{
          overflow: "hidden",
          animation: "company-profile-enter 250ms ease-out both",
          "@keyframes company-profile-enter": {
            from: { opacity: 0, transform: "translateY(10px)" },
            to: { opacity: 1, transform: "translateY(0)" },
          },
          "@media (prefers-reduced-motion: reduce)": {
            animation: "none",
          },
        }}
      >
        <Box
          sx={{
            height: 140,
            background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.18)}, ${alpha(theme.palette.secondary.main, 0.26)})`,
          }}
        />
        <Stack spacing={2.5} sx={{ p: { xs: 2, sm: 4 } }}>
          <Box
            sx={{
              display: "grid",
              placeItems: "center",
              width: 88,
              height: 88,
              mt: -8,
              border: 3,
              borderColor: "background.paper",
              borderRadius: "50%",
              overflow: "hidden",
              bgcolor: "background.paper",
              color: "primary.main",
              boxShadow: 2,
            }}
          >
            {company.logoUrl ? (
              <Box
                component="img"
                src={company.logoUrl}
                alt={`Logo ${company.companyName}`}
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
                sx={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            ) : (
              <CompanyIcon />
            )}
          </Box>

          <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
            {company.companyName}
          </Typography>

          {company.description && (
            <Typography
              color="text.secondary"
              sx={{ whiteSpace: "pre-line", lineHeight: 1.8 }}
            >
              {company.description}
            </Typography>
          )}

          {(company.address || company.website || company.contactEmail) && (
            <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3, bgcolor: "background.default" }}>
              <Stack spacing={1.25}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Thông tin liên hệ</Typography>
                {company.address && (
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                    <LocationOnIcon />
                    <Typography variant="body2" color="text.secondary">{company.address}</Typography>
                  </Stack>
                )}
                {company.contactEmail && (
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                    <EmailIcon />
                    <Typography variant="body2" color="text.secondary">{company.contactEmail}</Typography>
                  </Stack>
                )}
                {(company.contactEmail || company.website) && (
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { xs: "stretch", sm: "center" } }}>
                    {company.contactEmail && (
                      <Button component="a" href={`mailto:${company.contactEmail}`} variant="contained" startIcon={<EmailIcon />}>
                        Gửi email
                      </Button>
                    )}
                    {company.website && (
                      <Button component="a" href={company.website} target="_blank" rel="noopener noreferrer" variant="outlined" startIcon={<OpenInNewIcon />}>
                        Truy cập website
                      </Button>
                    )}
                  </Stack>
                )}
              </Stack>
            </Paper>
          )}
        </Stack>
      </Paper>
    </Container>
  );
}
