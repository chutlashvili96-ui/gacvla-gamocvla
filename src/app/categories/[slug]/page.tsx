export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <main className="page"><h1>Category</h1><p>{slug}</p></main>;
}
