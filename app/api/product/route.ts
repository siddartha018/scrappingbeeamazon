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

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const asin = searchParams.get("asin") || searchParams.get("query");

  if (!asin) {
    return NextResponse.json({ error: "asin (query) is required." }, { status: 400 });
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

  // Default to light_request=false for better chance of getting reviews; user can override.
  const params = new URLSearchParams({
    api_key: apiKey,
    query: asin,
    light_request: "false",
  });

  // Allow optional parameters from the request
  for (const key of booleanParams) {
    const value = parseBoolean(searchParams.get(key));
    if (value !== null) params.set(key, String(value));
  }

  for (const key of stringParams) {
    const value = searchParams.get(key);
    if (value) params.set(key, value);
  }

  try {
    const response = await fetch(`${SCRAPINGBEE_API}?${params.toString()}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    const payload = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: payload?.message || "ScrapingBee product request failed." },
        { status: response.status }
      );
    }

    return NextResponse.json(payload);
  } catch (error) {
    console.error("ScrapingBee product fetch failed", error);
    return NextResponse.json(
      { error: "Unexpected server error while contacting ScrapingBee." },
      { status: 500 }
    );
  }
}

