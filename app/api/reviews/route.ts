import { NextRequest, NextResponse } from "next/server";

const SCRAPINGBEE_API = "https://app.scrapingbee.com/api/v1/amazon/product";

const booleanParams = new Set([
  "add_html",
  "autoselect_variant",
  "light_request",
  "screenshot",
]);

const stringParams = new Set([
  "url",
  "country",
  "currency",
  "device",
  "domain",
  "language",
  "zip_code",
]);

function parseBoolean(value: string | null, fallback: boolean | null = null) {
  if (value === null) return fallback;
  if (value.toLowerCase() === "true") return true;
  if (value.toLowerCase() === "false") return false;
  return fallback;
}

type ScrapingBeeReview = {
  title?: string;
  rating?: number;
  content?: string;
  author?: string;
  date?: string;
};

type ScrapingBeeResponse = {
  asin: string;
  title?: string;
  product_name?: string;
  rating?: number;
  reviews_count?: number;
  reviews?: ScrapingBeeReview[];
  product_overview?: { title?: string; description?: string }[];
  price?: number;
  currency?: string;
  url?: string;
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const asin = searchParams.get("asin");

  if (!asin) {
    return NextResponse.json({ error: "asin is required." }, { status: 400 });
  }

  const apiKey = process.env.SCRAPINGBEE_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "SCRAPINGBEE_API_KEY is missing. Add it to .env.local and restart the dev server.",
      },
      { status: 500 }
    );
  }

  const query = new URLSearchParams({
    api_key: apiKey,
    query: asin,
    // Default to full JS render to maximize review scraping.
    light_request: "false",
  });

  // Optional booleans/strings aligned with ScrapingBee docs
  for (const key of booleanParams) {
    const value = parseBoolean(searchParams.get(key));
    if (value !== null) query.set(key, String(value));
  }

  for (const key of stringParams) {
    const value = searchParams.get(key);
    if (value) query.set(key, value);
  }

  try {
    const response = await fetch(`${SCRAPINGBEE_API}?${query.toString()}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    const payload = (await response.json()) as ScrapingBeeResponse & {
      message?: string;
    };

    if (!response.ok) {
      return NextResponse.json(
        { error: payload?.message || "ScrapingBee request failed." },
        { status: response.status }
      );
    }

    return NextResponse.json({
      asin: payload.asin,
      title: payload.title || payload.product_name,
      rating: payload.rating,
      reviews_count: payload.reviews_count,
      reviews: payload.reviews ?? [],
      product_overview: payload.product_overview ?? [],
      price: payload.price,
      currency: payload.currency,
      url: payload.url,
    });
  } catch (error) {
    console.error("ScrapingBee fetch failed", error);
    return NextResponse.json(
      { error: "Unexpected server error while contacting ScrapingBee." },
      { status: 500 }
    );
  }
}

