export default async function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <main className="page"><h1>Listing</h1><p>Listing: {id}</p></main>;
}
