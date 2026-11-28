import type { Category } from "@/types/category";

export function CategoryCard({ category }: { category: Category }) {
  return <a href={`/categories/${category.slug}`}>{category.name}</a>;
}
