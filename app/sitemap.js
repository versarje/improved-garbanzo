import { COMMUNITIES } from "../data/communities";

export default function sitemap() {
  const baseUrl = "https://yesilvadi.vercel.app/";

  const communityUrls = COMMUNITIES.map((item) => ({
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
