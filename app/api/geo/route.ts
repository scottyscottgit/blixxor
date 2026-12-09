import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");

  if (!q || q.trim().length < 2) {
    return NextResponse.json({ features: [] });
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      q.trim()
    )}&format=json&addressdetails=1&limit=6`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "BlixxorBTP/1.0 (contact@blixxor.app)",
        "Accept-Language": "fr,en;q=0.8",
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return NextResponse.json({ features: [] });
    }

    const data = await res.json();

    // Normalisation au format standard pour le frontend
    const features = (Array.isArray(data) ? data : []).map((item: any) => {
      const addr = item.address || {};
      const housenumber = addr.house_number || addr.housenumber || "";
      const street = addr.road || addr.pedestrian || addr.street || addr.suburb || item.name || "";
      const city = addr.city || addr.town || addr.village || addr.municipality || addr.county || "";
      const postcode = addr.postcode || "";
      const country = addr.country || "";

      return {
        properties: {
          housenumber,
          street,
          postcode,
          city,
          country,
          display_name: item.display_name,
        },
      };
    });

    return NextResponse.json({ features });
  } catch (error) {
    console.error("Erreur API Geo:", error);
    return NextResponse.json({ features: [] });
  }
}