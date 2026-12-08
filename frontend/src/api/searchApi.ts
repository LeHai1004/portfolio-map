import { api } from "./client";
import type {
  PagedResult,
  ProjectSummaryDto,
  ProjectType,
} from "./projectsApi";
import type { MapBounds } from "./mapApi";
import { toAbsoluteUrl } from "./toAbsoluteUrl";

export type ProjectSearchFilters = {
  keyword: string;
  types: ProjectType[];
  tagIds: number[];
  universityId: number | null;
};

export type NearbyProjectDto = ProjectSummaryDto & {
  distanceKm: number;
};

const SEARCH_PAGE_SIZE = 50;
const MAX_MAP_PAGE_SIZE = 500;

export async function searchProjects(
  filters: ProjectSearchFilters,
  page: number,
  bounds?: MapBounds,
  pageSize = SEARCH_PAGE_SIZE,
): Promise<PagedResult<ProjectSummaryDto>> {
  if (!Number.isInteger(page) || page < 1) {
    throw new RangeError("page phải từ 1 trở lên");
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_MAP_PAGE_SIZE) {
    throw new RangeError(`pageSize phải từ 1 đến ${MAX_MAP_PAGE_SIZE}`);
  }

  const params = new URLSearchParams();
  const keyword = filters.keyword.trim();
  if (keyword) params.append("keyword", keyword);
  for (const type of new Set(filters.types)) {
    params.append("types", type);
  }
  for (const tagId of new Set(filters.tagIds)) {
    params.append("tagIds", String(tagId));
  }
  if (filters.universityId !== null) {
    params.append("universityId", String(filters.universityId));
  }
  if (bounds) {
    params.append("minLat", String(bounds.minLat));
    params.append("maxLat", String(bounds.maxLat));
    params.append("minLng", String(bounds.minLng));
    params.append("maxLng", String(bounds.maxLng));
  }
  params.append("page", String(page));
  params.append("pageSize", String(pageSize));

  const response = await api.get<PagedResult<ProjectSummaryDto>>(
    "/api/projects",
    { params },
  );

  return {
    ...response.data,
    items: response.data.items.map((project) => ({
      ...project,
      thumbnailUrl: toAbsoluteUrl(project.thumbnailUrl),
    })),
  };
}

export async function getNearbyProjects(
  lat: number,
  lng: number,
  radiusKm: number,
): Promise<NearbyProjectDto[]> {
  const response = await api.get<NearbyProjectDto[]>("/api/projects/nearby", {
    params: { lat, lng, radiusKm },
  });
  return response.data.map((project) => ({
    ...project,
    thumbnailUrl: toAbsoluteUrl(project.thumbnailUrl),
  }));
}
