import { serializeJsonLd } from '@/lib/seo';

interface JsonLdProps {
  data: Record<string, unknown>;
}

export function JsonLd({ data }: JsonLdProps): JSX.Element {
  return (
    <script
      type="application/ld+json"
      // Safe: serialized via serializeJsonLd() escaping <, >, &, U+2028, and U+2029.
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
