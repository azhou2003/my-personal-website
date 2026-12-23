export interface PortfolioProject {
  title: string;
  description: string;
  date: string;
  tags: string[];
  images: string[];
  link?: string;
}

export type Project = PortfolioProject & { slug: string };
export interface Post {
  slug: string;
  title: string;
  summary: string;
  date: string;
  updated?: string;
  minutes: number;
}
