export default function Photo({ src, alt = "", eager }: { src: string; alt?: string; eager?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading={eager ? undefined : "lazy"} />;
}
