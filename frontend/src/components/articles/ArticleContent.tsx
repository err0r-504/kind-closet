import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type ArticleContentProps = {
  content: string;
  format?: string | null;
};

function ArticleContent({ content, format }: ArticleContentProps) {
  if (format === "text") {
    return (
      <div className="article-content text-base leading-relaxed whitespace-pre-line text-foreground/85">
        {content}
      </div>
    );
  }

  return (
    <div className="article-content">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}

export { ArticleContent };
export type { ArticleContentProps };
