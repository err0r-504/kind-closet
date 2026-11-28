import { useMemo } from "react";

import { isAxiosError } from "axios";
import { CalendarDays } from "lucide-react";
import { Link, useParams } from "react-router";

import placeholderImage from "@/assets/images/placeholder-image.png";
import { ArticleBreadcrumbs } from "@/components/articles/ArticleBreadcrumbs";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { ArticleCardSkeleton } from "@/components/articles/ArticleCardSkeleton";
import { ArticleContent } from "@/components/articles/ArticleContent";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useArticleQuery, useArticlesQuery } from "@/hooks/useArticles";
import {
  RELATED_ARTICLES_LIMIT,
  articleTags,
  formatArticleDate,
} from "@/lib/articles";

function ArticlePageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1000px] pb-16">
      <Skeleton className="mb-6 h-5 w-72" />
      <Skeleton className="h-[320px] w-full rounded-[20px] md:h-[420px]" />

      <div className="mt-8 flex flex-col gap-4">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-2/3" />
      </div>
    </div>
  );
}

function ArticleNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-col items-center justify-center gap-4 py-24 text-center">
      <p className="text-2xl font-bold text-foreground">Статья не найдена</p>
      <p className="text-sm text-muted-foreground">
        Возможно, материал снят с публикации или ссылка неверна.
      </p>
      <Button
        variant="green"
        render={<Link to="/articles" />}
        className="h-10 px-6 text-sm font-semibold"
      >
        Все статьи
      </Button>
    </div>
  );
}

type ArticleErrorStateProps = {
  onRetry: () => void;
  retrying: boolean;
};

function ArticleErrorState({ onRetry, retrying }: ArticleErrorStateProps) {
  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-[#EDE4D8] bg-background px-6 py-16 text-center">
      <p className="text-xl font-bold text-foreground">
        Не удалось загрузить статью
      </p>
      <p className="text-sm text-muted-foreground">
        Попробуйте обновить страницу ещё раз.
      </p>
      <Button
        type="button"
        variant="green"
        disabled={retrying}
        onClick={onRetry}
        className="h-10 px-6 text-sm font-semibold"
      >
        {retrying ? "Загружаем…" : "Повторить"}
      </Button>
    </div>
  );
}

export function ArticlePage() {
  const { id } = useParams<{ id: string }>();

  const {
    data: article,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useArticleQuery(id ?? "");

  const relatedQuery = useArticlesQuery({
    PageSize: RELATED_ARTICLES_LIMIT + 1,
  });

  const notFound =
    isError && isAxiosError(error) && error.response?.status === 404;

  const relatedArticles = useMemo(() => {
    const currentId = article?.id;

    return (relatedQuery.data ?? [])
      .filter((item) => item.id !== currentId)
      .slice(0, RELATED_ARTICLES_LIMIT);
  }, [relatedQuery.data, article?.id]);

  if (!id) {
    return <ArticleNotFound />;
  }

  if (isLoading) {
    return <ArticlePageSkeleton />;
  }

  if (notFound) {
    return <ArticleNotFound />;
  }

  if (isError || !article) {
    return (
      <ArticleErrorState
        onRetry={() => {
          void refetch();
        }}
        retrying={isFetching}
      />
    );
  }

  const title = article.title || "Без названия";
  const tags = articleTags(article.tags);
  const publishedAt = formatArticleDate(article.publishedAt);
  const cover = article.coverImageUrl || placeholderImage;

  return (
    <div className="mx-auto w-full max-w-[1000px] pb-16">
      <div className="mb-6">
        <ArticleBreadcrumbs title={title} />
      </div>

      <div className="relative overflow-hidden rounded-[20px] border border-[#EDE4D8]">
        <img
          src={cover}
          alt={title}
          className="h-[320px] w-full object-cover md:h-[420px]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"
          aria-hidden
        />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-6 md:p-8">
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="h-6 bg-white/90 px-3 text-xs font-semibold text-foreground"
                >
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          <h1 className="text-2xl leading-tight font-bold text-white md:text-4xl">
            {title}
          </h1>

          {publishedAt && (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/85">
              <CalendarDays className="size-4" aria-hidden />
              {publishedAt}
            </span>
          )}
        </div>
      </div>

      <section className="mt-8">
        {article.content ? (
          <ArticleContent
            content={article.content}
            format={article.contentFormat}
          />
        ) : (
          <p className="text-base text-muted-foreground">
            Текст статьи готовится к публикации.
          </p>
        )}
      </section>

      {(relatedQuery.isLoading || relatedArticles.length > 0) && (
        <section className="mt-12 flex flex-col gap-6">
          <h2 className="text-2xl font-bold text-foreground">Другие статьи</h2>

          {relatedQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: RELATED_ARTICLES_LIMIT }).map(
                (_, index) => (
                  <ArticleCardSkeleton key={index} />
                ),
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {relatedArticles.map((item, index) => (
                <ArticleCard
                  key={item.id ?? `related-${index}`}
                  image={item.coverImageUrl}
                  title={item.title ?? "Без названия"}
                  description={item.summary ?? "Описание скоро появится."}
                  date={formatArticleDate(item.publishedAt)}
                  tags={articleTags(item.tags)}
                  href={`/articles/${item.id ?? ""}`}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );

}
