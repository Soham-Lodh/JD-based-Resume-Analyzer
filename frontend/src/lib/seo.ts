import { useEffect } from "react";
import { SITE_URL } from "./brand";
import { trackPageView } from "./analytics";

type SeoOptions = {
  title: string;
  description: string;
  path?: string;
  noindex?: boolean;
};

function setMeta(attribute: "name" | "property", key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
}

function setCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.appendChild(link);
  }
  link.href = href;
}

/** Keeps the document head in sync with the current client-side view. */
export function useSeo({ title, description, path = "/", noindex = false }: SeoOptions) {
  useEffect(() => {
    const url = `${SITE_URL}${path}`;
    const image = `${SITE_URL}/og-image.png`;

    document.title = title;
    setMeta("name", "description", description);
    setMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large, max-snippet:-1");
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", url);
    setMeta("property", "og:image", image);
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    setMeta("name", "twitter:image", image);
    setCanonical(url);

    trackPageView(path, title);
  }, [title, description, path, noindex]);
}
