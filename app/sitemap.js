import { COMMUNITIES, PLATFORMS } from "../data/communities";
import { fetchFirebaseCommunities } from "../lib/firebase";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const baseUrl = "https://yesilvadi.vercel.app/";

  const fbItems = await fetchFirebaseCommunities();
  const approvedFbItems = fbItems.filter((item) => item.approved !== false);
  const allCommunities = [...approvedFbItems, ...COMMUNITIES];

  const staticPages = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/hakkimizda`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/iletisim`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/gizlilik-politikasi`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  const platformUrls = PLATFORMS.filter((p) => p !== "Hepsi").map(
    (platform) => ({
      url: `${baseUrl}/topluluk/${platform.toLowerCase()}`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    })
  );

  const communityUrls = allCommunities.map((item) => ({
    url: `${baseUrl}/topluluk/${item.platform.toLowerCase()}/${item.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticPages, ...platformUrls, ...communityUrls];
}
