const DATABASE_URL = "https://yesilvadi51-default-rtdb.firebaseio.com/";

export async function fetchFirebaseCommunities() {
  try {
    const res = await fetch(`${DATABASE_URL}/communities.json`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!data) return [];
    return Object.values(data).sort((a, b) => (b.id || 0) - (a.id || 0));
  } catch (err) {
    console.error("Firebase okuma hatası:", err);
    return [];
  }
}

export async function addFirebaseCommunity(item) {
  const res = await fetch(`${DATABASE_URL}/communities/${item.id}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(item),
  });
  return res.ok;
}
