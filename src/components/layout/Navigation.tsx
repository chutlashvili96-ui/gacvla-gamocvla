const links = [
  ["Home", "/"],
  ["Listings", "/listings"],
  ["Favorites", "/favorites"],
] as const;

export function Navigation() {
  return <nav aria-label="Main navigation">{links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}</nav>;
}
