import MarkerClusterGroup from "react-leaflet-cluster";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, type Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Fab,
  Fade,
  GlobalStyles,
  Paper,
  Skeleton,
  Slide,
  SvgIcon,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import {
  getMapPins,
  type MapBounds,
  type MapPin,
} from "../../api/mapApi";
import {
  searchProjects,
  type ProjectSearchFilters,
} from "../../api/searchApi";
import type { ProjectSummaryDto } from "../../api/projectsApi";
import { getUniversities } from "../../api/universitiesApi";
import { getTags } from "../../api/tagsApi";
import ProjectQuickViewPanel from "./ProjectQuickViewPanel";
import ProjectSearchBar from "../search/ProjectSearchBar";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Tự tạo icon ghim, vì icon mặc định của Leaflet bị lỗi khi dùng Vite
const pinIcon = new Icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function MapInteractionTracker({
  onInteractionChange,
  onBoundsChange,
}: {
  onInteractionChange: (interacting: boolean) => void;
  onBoundsChange: (bounds: MapBounds) => void;
}) {
  const map = useMap();
  const activeInteractions = useRef(new Set<string>());

  useMapEvents({
    dragstart: () => {
      activeInteractions.current.add("drag");
      onInteractionChange(true);
    },
    dragend: () => {
      activeInteractions.current.delete("drag");
      onInteractionChange(activeInteractions.current.size > 0);
    },
    zoomstart: () => {
      activeInteractions.current.add("zoom");
      onInteractionChange(true);
    },
    zoomend: () => {
      activeInteractions.current.delete("zoom");
      onInteractionChange(activeInteractions.current.size > 0);
      onBoundsChange(readMapBounds(map));
    },
    moveend: () => onBoundsChange(readMapBounds(map)),
  });

  return null;
}

function readMapBounds(map: LeafletMap): MapBounds {
  const bounds = map.getBounds();
  return {
    minLat: bounds.getSouth(),
    maxLat: bounds.getNorth(),
    minLng: bounds.getWest(),
    maxLng: bounds.getEast(),
  };
}

const mapStateStorageKey = "pm-map-state";

type StoredMapState = {
  center: [number, number];
  zoom: number;
  selectedProjectId: number | null;
  filters: ProjectSearchFilters;
};

const defaultSearchFilters: ProjectSearchFilters = {
  keyword: "",
  types: [],
  tagIds: [],
  universityId: null,
};

function readStoredMapState(): StoredMapState | null {
  try {
    const value: unknown = JSON.parse(
      sessionStorage.getItem(mapStateStorageKey) ?? "null",
    );
    if (typeof value !== "object" || value === null) return null;
    const state = value as Partial<StoredMapState>;
    const center = state.center;
    const filters = state.filters;
    if (
      !Array.isArray(center) || center.length !== 2 ||
      !center.every((part) => typeof part === "number" && Number.isFinite(part)) ||
      typeof state.zoom !== "number" || !Number.isFinite(state.zoom) ||
      (state.selectedProjectId !== null &&
        (typeof state.selectedProjectId !== "number" || !Number.isInteger(state.selectedProjectId))) ||
      typeof filters !== "object" || filters === null ||
      typeof filters.keyword !== "string" || !Array.isArray(filters.types) ||
      !Array.isArray(filters.tagIds) ||
      (filters.universityId !== null && typeof filters.universityId !== "number")
    ) return null;
    return {
      center: [center[0], center[1]],
      zoom: state.zoom,
      selectedProjectId: state.selectedProjectId,
      filters,
    };
  } catch {
    return null;
  }
}

function MapInstanceBinder({
  onMapReady,
  onBoundsChange,
}: {
  onMapReady: (map: LeafletMap) => void;
  onBoundsChange: (bounds: MapBounds) => void;
}) {
  const map = useMap();
  useEffect(() => {
    onMapReady(map);
    onBoundsChange(readMapBounds(map));
  }, [map, onBoundsChange, onMapReady]);
  return null;
}

function LocateIcon() {
  return (
    <SvgIcon aria-hidden="true">
      <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm8.9 3A9 9 0 0 0 13 3.1V1h-2v2.1A9 9 0 0 0 3.1 11H1v2h2.1a9 9 0 0 0 7.9 7.9V23h2v-2.1a9 9 0 0 0 7.9-7.9H23v-2h-2.1ZM12 19a7 7 0 1 1 0-14 7 7 0 0 1 0 14Z" />
    </SvgIcon>
  );
}

export default function MapView({
  onQuickViewOpenChange,
}: {
  onQuickViewOpenChange: (open: boolean) => void;
}) {
  const theme = useTheme();
  const prefersReducedMotion = useMediaQuery(
    "(prefers-reduced-motion: reduce)",
  );
  const mapRef = useRef<LeafletMap | null>(null);
  const [restoredState] = useState<StoredMapState | null>(readStoredMapState);
  const selectedProjectIdRef = useRef<number | null>(
    restoredState?.selectedProjectId ?? null,
  );
  const searchFiltersRef = useRef<ProjectSearchFilters>(
    restoredState?.filters ?? defaultSearchFilters,
  );
  const ignoreInitialSearchBarChangeRef = useRef(restoredState !== null);
  const isMapInteractingRef = useRef(false);
  const [viewBounds, setViewBounds] = useState<MapBounds | null>(null);
  const [debouncedBounds, setDebouncedBounds] = useState<MapBounds | null>(null);
  const [selectedPin, setSelectedPin] = useState<MapPin | null>(null);
  const [isMapInteracting, setIsMapInteracting] = useState(false);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(
    null,
  );
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [searchFilters, setSearchFilters] = useState<ProjectSearchFilters>(
    searchFiltersRef.current,
  );
  const hasSearchFilters =
    searchFilters.keyword.trim().length > 0 ||
    searchFilters.types.length > 0 ||
    searchFilters.tagIds.length > 0 ||
    searchFilters.universityId !== null;
  const hasProjectSearchFilters =
    searchFilters.keyword.trim().length > 0 ||
    searchFilters.universityId !== null;
  useEffect(() => {
    if (!viewBounds) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setDebouncedBounds(viewBounds);
    }, 400);

    return () => window.clearTimeout(timeoutId);
  }, [viewBounds]);
  const pinsQuery = useQuery({
    queryKey: [
      "map-results",
      hasProjectSearchFilters
        ? "search"
        : hasSearchFilters
          ? "filtered-pins"
          : "viewport-pins",
      hasProjectSearchFilters
        ? searchFilters
        : [debouncedBounds, searchFilters.types, searchFilters.tagIds],
    ],
    queryFn: async () => {
      if (hasProjectSearchFilters) {
        const results = await searchProjects(searchFilters, 1);
        return results.items.map((project): MapPin => ({
          id: project.id,
          title: project.title,
          lat: project.latitude,
          lng: project.longitude,
          type: project.type,
          thumbnailUrl: project.thumbnailUrl,
        }));
      }

      if (!debouncedBounds) {
        throw new Error("Không thể tải ghim khi chưa xác định khung bản đồ.");
      }
      return getMapPins(debouncedBounds, {
        types: searchFilters.types,
        tagIds: searchFilters.tagIds,
      });
    },
    enabled: hasProjectSearchFilters || debouncedBounds !== null,
    placeholderData: hasSearchFilters
      ? undefined
      : (previousPins, previousQuery) =>
          previousQuery?.queryKey[1] === "viewport-pins"
            ? previousPins
            : undefined,
  });
  const pins = pinsQuery.data ?? [];
  const saveMapState = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    try {
      const center = map.getCenter();
      const state: StoredMapState = {
        center: [center.lat, center.lng],
        zoom: map.getZoom(),
        selectedProjectId: selectedProjectIdRef.current,
        filters: searchFiltersRef.current,
      };
      sessionStorage.setItem(mapStateStorageKey, JSON.stringify(state));
    } catch {
      // Keep the map usable when session storage is unavailable.
    }
  }, []);
  const statusDuration =
    isMapInteracting || prefersReducedMotion ? 0 : 250;
  const universitiesQuery = useQuery({
    queryKey: ["universities"],
    queryFn: getUniversities,
  });
  const tagsQuery = useQuery({
    queryKey: ["tags"],
    queryFn: getTags,
  });
  const handleMapReady = useCallback((map: LeafletMap) => {
    mapRef.current = map;
  }, []);
  const handleBoundsChange = useCallback((bounds: MapBounds) => {
    setViewBounds(bounds);
    saveMapState();
  }, [saveMapState]);
  const handleMapInteractionChange = useCallback((interacting: boolean) => {
    isMapInteractingRef.current = interacting;
    setIsMapInteracting(interacting);
  }, []);
  const handleSearchFiltersChange = useCallback((filters: ProjectSearchFilters) => {
    if (ignoreInitialSearchBarChangeRef.current) {
      ignoreInitialSearchBarChangeRef.current = false;
      return;
    }
    searchFiltersRef.current = filters;
    setSearchFilters(filters);
    saveMapState();
  }, [saveMapState]);
  const closeQuickView = useCallback(() => {
    selectedProjectIdRef.current = null;
    setSelectedPin(null);
    saveMapState();
  }, [saveMapState]);

  useEffect(() => {
    onQuickViewOpenChange(selectedPin !== null);
  }, [onQuickViewOpenChange, selectedPin]);

  useEffect(() => {
    const selectedProjectId = selectedProjectIdRef.current;
    if (selectedProjectId === null || selectedPin !== null) return;
    const pin = pins.find((item) => item.id === selectedProjectId);
    if (pin) setSelectedPin(pin);
  }, [pins, selectedPin]);
  const handleFlyToProject = useCallback((project: ProjectSummaryDto) => {
    const map = mapRef.current;
    if (!map) return;

    const destination: [number, number] = [project.latitude, project.longitude];
    const zoom = Math.max(map.getZoom(), 15);
    if (prefersReducedMotion) {
      map.setView(destination, zoom);
    } else {
      map.flyTo(destination, zoom, { duration: 1.2 });
    }
  }, [prefersReducedMotion]);

  const locateUser = () => {
    if (!navigator.geolocation) {
      setLocationError("Trình duyệt không hỗ trợ định vị.");
      return;
    }

    setLocationError(null);
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const location: [number, number] = [coords.latitude, coords.longitude];
        setUserLocation(location);

        if (!isMapInteractingRef.current) {
          mapRef.current?.flyTo(
            location,
            Math.max(mapRef.current.getZoom(), 15),
            { duration: 1.2 },
          );
        }
        setIsLocating(false);
      },
      () => {
        setLocationError(
          "Không lấy được vị trí. Hãy cho phép trình duyệt truy cập vị trí.",
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  return (
    <Box sx={{ position: "relative", width: "100%", height: "100%" }}>
      <GlobalStyles styles={{
        ".leaflet-control-zoom": { border: "0 !important", boxShadow: `${theme.shadows[6]} !important`, borderRadius: "14px !important", overflow: "hidden" },
        ".leaflet-control-zoom a": { width: "38px !important", height: "38px !important", lineHeight: "38px !important", color: `${theme.palette.primary.main} !important`, background: `${theme.palette.background.paper} !important`, border: "0 !important", fontWeight: "600 !important", transition: "transform 160ms ease, opacity 160ms ease" },
        ".leaflet-control-zoom a:hover": { background: `${theme.palette.background.default} !important`, transform: "translateY(-2px)" },
        "@media (prefers-reduced-motion: reduce)": { ".leaflet-control-zoom a": { transition: "none !important" } },
      }} />
      <ProjectSearchBar
        tags={tagsQuery.data ?? []}
        universities={universitiesQuery.data ?? []}
        onChange={handleSearchFiltersChange}
        onFlyToProject={handleFlyToProject}
        disableAnimation={isMapInteracting}
      />
      <MapContainer
        center={restoredState?.center ?? [16.0544, 108.2022]}
        zoom={restoredState?.zoom ?? 12}
        style={{ height: "100%", width: "100%" }}
      >
        <MapInstanceBinder
          onMapReady={handleMapReady}
          onBoundsChange={handleBoundsChange}
        />
        <MapInteractionTracker
          onInteractionChange={handleMapInteractionChange}
          onBoundsChange={handleBoundsChange}
        />
        <TileLayer
          attribution="&copy; OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {(universitiesQuery.data ?? []).map((university) => (
          <CircleMarker
            key={university.id}
            center={[university.latitude, university.longitude]}
            radius={8}
            pathOptions={{
              color: theme.palette.background.paper,
              weight: 3,
              fillColor: theme.palette.secondary.main,
              fillOpacity: 1,
            }}
          >
            <Popup>{university.name}</Popup>
          </CircleMarker>
        ))}
        <MarkerClusterGroup chunkedLoading>
          {pins.map((pin) => (
            <Marker
              key={pin.id}
              position={[pin.lat, pin.lng]}
              icon={pinIcon}
              eventHandlers={{
                click: () => {
                  selectedProjectIdRef.current = pin.id;
                  setSelectedPin(pin);
                  saveMapState();
                },
              }}
            />
          ))}
        </MarkerClusterGroup>
        {userLocation && (
          <CircleMarker
            center={userLocation}
            radius={8}
            pathOptions={{
              color: theme.palette.background.paper,
              weight: 3,
              fillColor: theme.palette.info.main,
              fillOpacity: 1,
            }}
          />
        )}
      </MapContainer>
      <Box
        sx={{
          position: "absolute",
          bottom: 24,
          left: "50%",
          zIndex: theme.zIndex.fab,
          bgcolor: "background.paper",
          color: "primary.main",
          boxShadow: theme.shadows[6],
          borderRadius: 3,
          transition: prefersReducedMotion ? "none" : "transform 160ms ease, opacity 160ms ease",
          "&:hover": { bgcolor: "background.paper", transform: "translateY(-3px)" },
          "&.Mui-disabled": { bgcolor: "background.paper", color: "primary.main", opacity: 0.65 },
          width: {
            xs: "calc(100% - 32px)",
            sm: "min(440px, calc(100% - 48px))",
          },
          transform: "translateX(-50%)",
          pointerEvents: "none",
        }}
      >
        <Fade
          in={
            pinsQuery.isPending ||
            pinsQuery.isError ||
            (pinsQuery.isSuccess && pins.length === 0)
          }
          timeout={statusDuration}
          mountOnEnter
          unmountOnExit
        >
          <Slide
            in={
              pinsQuery.isPending ||
              pinsQuery.isError ||
              (pinsQuery.isSuccess && pins.length === 0)
            }
            direction="up"
            timeout={statusDuration}
            mountOnEnter
            unmountOnExit
          >
            <Box sx={{ pointerEvents: "auto" }}>
              {pinsQuery.isPending ? (
                <Paper
                  role="status"
                  aria-label="Đang tải dự án"
                  sx={{ p: 2, borderRadius: 2 }}
                >
                  <Skeleton
                    animation={
                      isMapInteracting || prefersReducedMotion
                        ? false
                        : "pulse"
                    }
                    width="70%"
                  />
                  <Skeleton
                    animation={
                      isMapInteracting || prefersReducedMotion
                        ? false
                        : "pulse"
                    }
                    width="45%"
                  />
                </Paper>
              ) : pinsQuery.isError ? (
                <Alert
                  severity="error"
                  action={
                    <Button
                      color="inherit"
                      size="small"
                      onClick={() => void pinsQuery.refetch()}
                    >
                      Thử lại
                    </Button>
                  }
                >
                  Không tải được dự án. Vui lòng thử lại.
                </Alert>
              ) : (
                <Alert severity="info">
                  {hasSearchFilters
                    ? "Không có dự án phù hợp."
                    : "Không có ghim trong khu vực bản đồ này."}
                </Alert>
              )}
            </Box>
          </Slide>
        </Fade>
      </Box>
      <Fab
        aria-label="Về vị trí của tôi"
        color="primary"
        size="medium"
        onClick={locateUser}
        disabled={isMapInteracting || isLocating}
        sx={{
          position: "absolute",
          top: 16,
          right: 16,
          zIndex: theme.zIndex.fab,
        }}
      >
        <LocateIcon />
      </Fab>
      {(locationError || universitiesQuery.isError) && (
        <Alert
          severity="error"
          onClose={() => setLocationError(null)}
          sx={{
            position: "absolute",
            top: 80,
            right: 16,
            zIndex: theme.zIndex.fab,
            maxWidth: { xs: "calc(100% - 32px)", sm: 360 },
          }}
        >
          {locationError ??
            "Không tải được danh sách trường đại học. Vui lòng thử lại sau."}
        </Alert>
      )}
      <ProjectQuickViewPanel
        pin={selectedPin}
        onClose={closeQuickView}
        disableTransition={isMapInteracting}
      />
    </Box>
  );
}
