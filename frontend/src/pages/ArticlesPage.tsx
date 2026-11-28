import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";

import crossIcon from "@/assets/icons/cross.svg";
import searchIcon from "@/assets/icons/search.svg";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { ArticleCardSkeleton } from "@/components/articles/ArticleCardSkeleton";
import { ArticlesEmptyState } from "@/components/articles/ArticlesEmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useArticlesPagesQuery } from "@/hooks/useArticles";
import {
  ARTICLE_PAGE_SIZE,
  articleTags,
  articlesParamNames,
  buildArticlesQuery,
  formatArticleDate,
  matchesArticleSearch,
} from "@/lib/articles";
import { parseNumberParam } from "@/lib/catalogFilters";

const SEARCH_DEBOUNCE_MS = 300;

type UrlPatch = Record<string, string | null>;

type UpdateParamsOptions = {
  resetPage?: boolean;
  replace?: boolean;
};

export function ArticlesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get(articlesParamNames.search) ?? "";
  const page = Math.max(
    1,
    parseNumberParam(searchParams.get(articlesParamNames.page)) ?? 1,
  );

  const [searchInput, setSearchInput] = useState(search);
  const lastWrittenSearch = useRef(search);

  const updateParams = useCallback(
    (patch: UrlPatch, options?: UpdateParamsOptions) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);

          for (const [key, value] of Object.entries(patch)) {
            if (value === null || value === "") {
              next.delete(key);
            } else {
              next.set(key, value);
            }
          }

          if (options?.resetPage ?? true) {
            next.delete(articlesParamNames.page);
          }

          return next;
        },
        { replace: options?.replace ?? false },
      );
    },
    [setSearchParams],
  );

  useEffect(() => {
    if (searchInput === search) {
      return;
    }

    const timer = window.setTimeout(() => {
      lastWrittenSearch.current = searchInput;
      updateParams(
        { [articlesParamNames.search]: searchInput },
        { replace: true },
      );
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchInput, search, updateParams]);

  useEffect(() => {
    if (search !== lastWrittenSearch.current) {
      lastWrittenSearch.current = search;
      setSearchInput(search);
    }
  }, [search]);

  const handleSearchSubmit = useCallback(() => {
    lastWrittenSearch.current = searchInput;
    updateParams(
      { [articlesParamNames.search]: searchInput },
      { replace: true },
    );
  }, [searchInput, updateParams]);

  const handleClearSearch = useCallback(() => {
    lastWrittenSearch.current = "";
    setSearchInput("");
    updateParams({ [articlesParamNames.search]: null }, { replace: true });
  }, [updateParams]);

  const handleLoadMore = useCallback(() => {
    updateParams(
      { [articlesParamNames.page]: String(page + 1) },
      { resetPage: false },
    );
  }, [page, updateParams]);

  const queryParams = useMemo(() => buildArticlesQuery(search), [search]);

  const results = useArticlesPagesQuery(queryParams, page);

  const isLoading = results[0]?.isLoading ?? false;
  const isFetching = results.some((result) => result.isFetching);

  const articles = results.flatMap((result) => result.data ?? []);

  const visibleArticles = useMemo(
    () => articles.filter((article) => matchesArticleSearch(article, search)),
    [articles, search],
  );

  const lastCompletedSize =
    results.filter((result) => result.data !== undefined).at(-1)?.data
      ?.length ?? 0;
  const hasMore = lastCompletedSize >= ARTICLE_PAGE_SIZE;

  return (
    <div className="mx-auto w-full max-w-[1600px] pb-16">
      <div className="mb-6 flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-foreground">Полезное</h1>
        <p className="text-base text-muted-foreground">
          Статьи и инструкции о подготовке, сортировке и уходе за вещами, а
          также об осознанном потреблении.
        </p>
      </div>

      <div className="relative mb-6 w-full">
        <img
          src={searchIcon}
          alt=""
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 opacity-70"
        />
        <Input
          type="text"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              handleSearchSubmit();
            }
          }}
          placeholder="Поиск по статьям..."
          aria-label="Поиск по статьям"
          className="h-14 w-full rounded-search border border-input-border bg-white pr-36 pl-14 text-base shadow-search placeholder:font-normal placeholder:text-muted-foreground"
        />

        <div className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-2">
          {searchInput.length > 0 && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="Очистить поиск"
              className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted"
            >
              <img src={crossIcon} alt="" aria-hidden className="size-4" />
            </button>
          )}
          <Button
            type="button"
            variant="green"
            onClick={handleSearchSubmit}
            className="h-10 rounded-search px-6 text-base font-semibold"
          >
            Найти
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: ARTICLE_PAGE_SIZE }).map((_, index) => (
            <ArticleCardSkeleton key={index} />
          ))}
        </div>
      ) : visibleArticles.length === 0 ? (
        <ArticlesEmptyState
          searching={search.trim().length > 0}
          onClearSearch={handleClearSearch}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleArticles.map((article, index) => (
            <ArticleCard
              key={article.id ?? `article-${index}`}
              image={article.coverImageUrl}
              title={article.title ?? "Без названия"}
              description={article.summary ?? "Описание скоро появится."}
              date={formatArticleDate(article.publishedAt)}
              tags={articleTags(article.tags)}
              href={`/articles/${article.id ?? ""}`}
            />
          ))}
        </div>
      )}

      {!isLoading && hasMore && (
        <div className="flex flex-col items-center gap-3 pt-6">
          <Button
            type="button"
            variant="green"
            size="lg"
            disabled={isFetching}
            onClick={handleLoadMore}
            className="h-11 min-w-[200px] text-base font-semibold"
          >
            {isFetching ? "Загружаем…" : "Показать ещё"}
          </Button>
          <span className="text-sm font-semibold text-muted-foreground">
            Страница {page}
          </span>
        </div>
      )}
    </div>
  );

}
