import { useState } from "react";
import { Box } from "@mui/material";
import MapView from "../features/map/MapView";
import ChatWidget from "../components/chat/ChatWidget";

export default function HomePage() {
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  return (
    <>
      <MapView onQuickViewOpenChange={setQuickViewOpen} />
      <Box
        sx={{
          visibility: quickViewOpen ? "hidden" : "visible",
          pointerEvents: quickViewOpen ? "none" : "auto",
        }}
      >
        <ChatWidget />
      </Box>
    </>
  );
}
