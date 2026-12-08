import { Suspense, lazy } from "react";
import { Box, CircularProgress } from "@mui/material";
import ChatWidget from "../components/chat/ChatWidget";

const MapView = lazy(() => import("../features/map/MapView"));

export default function HomePage() {
  return (
    <>
      <Suspense
        fallback={
          <Box
            role="status"
            aria-label="Đang tải bản đồ"
            sx={{
              display: "grid",
              placeItems: "center",
              width: "100%",
              height: "100%",
            }}
          >
            <CircularProgress />
          </Box>
        }
      >
        <MapView />
      </Suspense>
      <ChatWidget />
    </>
  );
}
