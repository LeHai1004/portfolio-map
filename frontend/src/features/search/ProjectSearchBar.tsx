import { useEffect, useMemo, useState, type FormEvent, type KeyboardEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  OutlinedInput,
  Paper,
  Popover,
  Select,
  SvgIcon,
  TextField,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { searchWithAi } from "../../api/aiApi";
import type { ProjectType, ProjectSummaryDto } from "../../api/projectsApi";
import { searchProjects, type ProjectSearchFilters } from "../../api/searchApi";
import type { TagDto } from "../../api/tagsApi";
import type { UniversityDto } from "../../api/universitiesApi";

const projectTypes: ProjectType[] = ["Web", "Mobile", "Game", "AI", "Other"];
const typeLabels: Record<ProjectType, string> = {
  Web: "Web",
  Mobile: "Mobile",
  Game: "Game",
  AI: "AI",
  Other: "Khác",
};

type SearchResult = {
  filters: ProjectSearchFilters;
  fromAi: boolean;
  noResults: boolean;
};

export default function ProjectSearchBar({
  tags,
  universities,
  onChange,
  onFlyToProject,
  disableAnimation,
}: {
  tags: TagDto[];
  universities: UniversityDto[];
  onChange: (filters: ProjectSearchFilters) => void;
  onFlyToProject: (project: ProjectSummaryDto) => void;
  disableAnimation: boolean;
}) {
  const theme = useTheme();
  const prefersReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [selectedTypes, setSelectedTypes] = useState<ProjectType[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [selectedUniversityId, setSelectedUniversityId] = useState<number | null>(null);
  const [filterAnchor, setFilterAnchor] = useState<HTMLButtonElement | null>(null);
  const [showAiChips, setShowAiChips] = useState(false);
  const [noResults, setNoResults] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const transition = disableAnimation || prefersReducedMotion ? "none" : "transform 160ms ease, opacity 160ms ease";

  const filters = useMemo<ProjectSearchFilters>(() => ({
    keyword: debouncedKeyword,
    types: selectedTypes,
    tagIds: selectedTagIds,
    universityId: selectedUniversityId,
  }), [debouncedKeyword, selectedTypes, selectedTagIds, selectedUniversityId]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedKeyword(keyword.trim().length >= 2 ? keyword.trim() : "");
    }, keyword.trim().length >= 2 ? 300 : 0);
    return () => window.clearTimeout(timeoutId);
  }, [keyword]);

  useEffect(() => {
    onChange(filters);
  }, [filters, onChange]);

  const suggestionsQuery = useQuery({
    queryKey: ["smart-search-suggestions", filters],
    queryFn: () => searchProjects(filters, 1),
    enabled: debouncedKeyword.length >= 2,
    staleTime: 15_000,
  });

  const aiSearchMutation = useMutation<SearchResult, Error, string>({
    mutationFn: async (query) => {
      const parsed = await searchWithAi(query);
      const aiFilters: ProjectSearchFilters = {
        keyword: parsed.keyword.trim(),
        types: parsed.types,
        tagIds: parsed.tagIds,
        universityId: parsed.universityId,
      };
      const aiResults = await searchProjects(aiFilters, 1);
      if (aiResults.totalItems > 0) {
        return { filters: aiFilters, fromAi: true, noResults: false };
      }

      const withoutKeyword = { ...aiFilters, keyword: "" };
      const hasFacets = withoutKeyword.types.length > 0 ||
        withoutKeyword.tagIds.length > 0 || withoutKeyword.universityId !== null;
      if (hasFacets && (await searchProjects(withoutKeyword, 1)).totalItems > 0) {
        return { filters: withoutKeyword, fromAi: true, noResults: false };
      }

      const keywordFallback: ProjectSearchFilters = {
        keyword: query.trim(),
        types: selectedTypes,
        tagIds: selectedTagIds,
        universityId: selectedUniversityId,
      };
      const fallbackResults = await searchProjects(keywordFallback, 1);
      return {
        filters: keywordFallback,
        fromAi: false,
        noResults: fallbackResults.totalItems === 0,
      };
    },
    onSuccess: (result) => {
      setKeyword(result.filters.keyword);
      setDebouncedKeyword(result.filters.keyword);
      setSelectedTypes(result.filters.types);
      setSelectedTagIds(result.filters.tagIds);
      setSelectedUniversityId(result.filters.universityId);
      setShowAiChips(result.fromAi);
      setNoResults(result.noResults);
      setErrorMessage("");
      setFilterAnchor(null);
    },
    onError: () => {
      setErrorMessage("Không thể phân tích câu tìm kiếm. Vui lòng thử lại.");
      setNoResults(false);
    },
  });

  const updateKeyword = (value: string) => {
    setKeyword(value);
    setShowAiChips(false);
    setNoResults(false);
    setErrorMessage("");
    if (value.trim().length < 2) setDebouncedKeyword("");
  };

  const toggleType = (type: ProjectType) => {
    setSelectedTypes((current) => current.includes(type)
      ? current.filter((item) => item !== type)
      : [...current, type]);
    setShowAiChips(false);
    setNoResults(false);
  };

  const updateTags = (value: number[] | string) => {
    setSelectedTagIds(typeof value === "string" ? value.split(",").map(Number) : value);
    setShowAiChips(false);
    setNoResults(false);
  };

  const submitSearch = () => {
    const query = keyword.trim();
    if (!query || aiSearchMutation.isPending) return;
    if (query.split(/\s+/).filter(Boolean).length >= 3) {
      aiSearchMutation.mutate(query);
    } else {
      setDebouncedKeyword(query);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitSearch();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      submitSearch();
    }
  };

  const clearFilters = () => {
    setKeyword("");
    setDebouncedKeyword("");
    setSelectedTypes([]);
    setSelectedTagIds([]);
    setSelectedUniversityId(null);
    setShowAiChips(false);
    setNoResults(false);
    setErrorMessage("");
    setFilterAnchor(null);
  };

  const removeAiType = (type: ProjectType) =>
    setSelectedTypes((current) => current.filter((item) => item !== type));
  const removeAiTag = (tagId: number) =>
    setSelectedTagIds((current) => current.filter((item) => item !== tagId));
  const removeAiKeyword = () => {
    setKeyword("");
    setDebouncedKeyword("");
  };

  const suggestions = suggestionsQuery.data?.items.slice(0, 6) ?? [];
  const hasAnyFilter = Boolean(debouncedKeyword) || selectedTypes.length > 0 ||
    selectedTagIds.length > 0 || selectedUniversityId !== null;

  return (
    <Box sx={{
      position: "absolute",
      top: { xs: 10, sm: 16 },
      left: "50%",
      zIndex: theme.zIndex.appBar,
      width: { xs: "calc(100% - 20px)", sm: "min(680px, calc(100% - 40px))" },
      transform: "translateX(-50%)",
      pointerEvents: "none",
    }}>
      <Paper
        component="form"
        onSubmit={handleSubmit}
        elevation={5}
        sx={{
          p: { xs: 1, sm: 1.25 },
          borderRadius: 3,
          pointerEvents: "auto",
          backdropFilter: "blur(12px)",
          bgcolor: "background.paper",
          boxShadow: theme.shadows[6],
        }}
      >
        <TextField
          fullWidth
          size="small"
          value={keyword}
          onChange={(event) => updateKeyword(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Tìm dự án, công nghệ, trường… hoặc hỏi bằng câu"
          slotProps={{
            htmlInput: { "aria-label": "Tìm dự án hoặc hỏi bằng câu" },
            input: {
              startAdornment: <InputAdornment position="start">
                <SvgIcon sx={{ color: "primary.main" }} aria-hidden="true">
                  <path d="M15.5 14h-.79l-.28-.27A6.5 6.5 0 1 0 14 15.5l.27.28v.79L20 22l2-2-6.5-6ZM10 14a4 4 0 1 1 0-8 4 4 0 0 1 0 8Z" />
                </SvgIcon>
              </InputAdornment>,
              endAdornment: aiSearchMutation.isPending
                ? <InputAdornment position="end"><CircularProgress size={17} aria-label="Đang tìm bằng AI" /></InputAdornment>
                : undefined,
            },
          }}
          sx={{
            "& .MuiOutlinedInput-root": {
              borderRadius: 2.5,
              bgcolor: "background.paper",
              transition,
              "& fieldset": { borderColor: "divider" },
              "&:hover fieldset": { borderColor: "primary.light" },
            },
          }}
        />

        {debouncedKeyword.length >= 2 && suggestions.length > 0 && (
          <Paper
            elevation={3}
            role="listbox"
            aria-label="Gợi ý dự án"
            sx={{ mt: 0.75, p: 0.5, maxHeight: 270, overflowY: "auto", borderRadius: 2 }}
          >
            {suggestions.map((project) => (
              <Button
                key={project.id}
                fullWidth
                role="option"
                onClick={() => onFlyToProject(project)}
                sx={{ justifyContent: "flex-start", textAlign: "left", color: "text.primary", py: 0.75 }}
              >
                <Typography variant="body2" noWrap>
                  {project.title} · {typeLabels[project.type]}
                </Typography>
              </Button>
            ))}
          </Paper>
        )}

        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mt: 1, overflow: "hidden" }}>
          <Box sx={{ display: "flex", gap: 0.75, overflowX: "auto", flex: 1, py: 0.25, scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
            {projectTypes.map((type) => {
              const selected = selectedTypes.includes(type);
              return (
                <Chip
                  key={type}
                  label={typeLabels[type]}
                  clickable
                  color={selected ? "primary" : "default"}
                  variant={selected ? "filled" : "outlined"}
                  onClick={() => toggleType(type)}
                  aria-pressed={selected}
                  sx={{ flexShrink: 0, transition }}
                />
              );
            })}
          </Box>
          <Button
            size="small"
            aria-label="Thêm lọc tag và trường"
            aria-expanded={Boolean(filterAnchor)}
            onClick={(event) => setFilterAnchor(event.currentTarget)}
            sx={{ flexShrink: 0, minWidth: "auto", px: 1, whiteSpace: "nowrap" }}
          >
            Thêm lọc
          </Button>
          {hasAnyFilter && (
            <Button size="small" onClick={clearFilters} sx={{ flexShrink: 0, minWidth: "auto", px: 0.5, whiteSpace: "nowrap" }}>
              Xóa lọc
            </Button>
          )}
        </Box>

        {showAiChips && (
          <Box aria-label="Bộ lọc từ AI" sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 0.75 }}>
            {debouncedKeyword && <Chip size="small" label={`Từ khóa: ${debouncedKeyword}`} onDelete={removeAiKeyword} />}
            {selectedTypes.map((type) => <Chip key={type} size="small" label={typeLabels[type]} onDelete={() => removeAiType(type)} />)}
            {selectedTagIds.map((id) => {
              const tag = tags.find((item) => item.id === id);
              return <Chip key={id} size="small" label={tag?.name ?? `Tag ${id}`} onDelete={() => removeAiTag(id)} />;
            })}
            {selectedUniversityId !== null && (
              <Chip
                size="small"
                label={universities.find((item) => item.id === selectedUniversityId)?.name ?? "Trường"}
                onDelete={() => setSelectedUniversityId(null)}
              />
            )}
          </Box>
        )}

        {errorMessage && <Typography role="status" variant="caption" color="error" sx={{ display: "block", mt: 0.5 }}>{errorMessage}</Typography>}
        {noResults && (
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, mt: 0.5 }}>
            <Typography role="status" variant="caption" color="text.secondary">Không thấy dự án phù hợp</Typography>
            <Button size="small" onClick={clearFilters}>Xóa tìm kiếm</Button>
          </Box>
        )}
      </Paper>

      <Popover
        open={Boolean(filterAnchor)}
        anchorEl={filterAnchor}
        onClose={() => setFilterAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { width: { xs: "calc(100vw - 32px)", sm: 340 }, p: 2, borderRadius: 2.5 } } }}
      >
        <Box sx={{ display: "grid", gap: 1.5 }}>
          <FormControl fullWidth size="small">
            <InputLabel id="smart-search-tags-label">Tag công nghệ</InputLabel>
            <Select<number[]>
              labelId="smart-search-tags-label"
              multiple
              value={selectedTagIds}
              onChange={(event) => updateTags(event.target.value)}
              input={<OutlinedInput label="Tag công nghệ" />}
              renderValue={(selected) => tags.filter((tag) => selected.includes(tag.id)).map((tag) => tag.name).join(", ")}
            >
              {tags.map((tag) => <MenuItem key={tag.id} value={tag.id}>{tag.name}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl fullWidth size="small">
            <InputLabel id="smart-search-university-label">Trường đại học</InputLabel>
            <Select<number | "">
              labelId="smart-search-university-label"
              value={selectedUniversityId ?? ""}
              label="Trường đại học"
              onChange={(event) => {
                const value = event.target.value;
                setSelectedUniversityId(value === "" ? null : Number(value));
                setShowAiChips(false);
                setNoResults(false);
              }}
            >
              <MenuItem value=""><em>Tất cả trường</em></MenuItem>
              {universities.map((university) => <MenuItem key={university.id} value={university.id}>{university.name}</MenuItem>)}
            </Select>
          </FormControl>
          {hasAnyFilter && <Button size="small" onClick={clearFilters} sx={{ justifySelf: "start" }}>Xóa lọc</Button>}
        </Box>
      </Popover>
    </Box>
  );
}
