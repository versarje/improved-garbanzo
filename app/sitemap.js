import { COMMUNITIES } from "../data/communities";
import { fetchFirebaseCommunities } from "../lib/firebase";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const baseUrl = "https://yesilvadi.vercel.app/";
  const fbItems = await fetchFirebaseCommunities();
  const all = [...fbItems, ...COMMUNITIES];

  const communityUrls = all.map((item) => ({
    url: `${baseUrl}/topluluk/${item.platform.toLowerCase()}/${item.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    ...communityUrls,
  ];
}
