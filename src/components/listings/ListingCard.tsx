import type { Listing } from "@/types/listing";

export function ListingCard({ listing }: { listing: Listing }) {
  return <article><h2><a href={`/listings/${listing.id}`}>{listing.title}</a></h2>{listing.description && <p>{listing.description}</p>}</article>;
}
