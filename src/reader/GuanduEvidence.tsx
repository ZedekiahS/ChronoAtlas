import { guanduSources } from "./guanduSources";
import type { GuanduSource } from "./guandu";

export default function Source({ id }: { id: GuanduSource }) {
  const { excerpt, work, layer, url } = guanduSources[id];
  return <figure>
    <blockquote>「{excerpt}」</blockquote>
    <figcaption><a href={url} target="_blank" rel="noreferrer">{work}</a> · {layer}</figcaption>
  </figure>;
}
