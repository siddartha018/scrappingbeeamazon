import { NextRequest, NextResponse } from "next/server";

const SCRAPINGBEE_SEARCH_API = "https://app.scrapingbee.com/api/v1/amazon/search";

const booleanParams = new Set(["add_html", "light_request", "screenshot", "autoselect_variant"]);
const stringParams = new Set([
  "country",
  "currency",
  "device",
  "domain",
  "language",
  "zip_code",
  "category_id",
  "merchant_id",
  "sort_by",
]);
const numberParams = new Set(["pages", "start_page"]);

function parseBoolean(value: string | null, fallback: boolean | null = null) {
  if (value === null) return fallback;
  if (value.toLowerCase() === "true") return true;
  if (value.toLowerCase() === "false") return false;
  return fallback;
}

function parseNumber(value: string | null) {
  if (value === null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("query");

  if (!query) {
    return NextResponse.json({ error: "query is required." }, { status: 400 });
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

  const params = new URLSearchParams({
    api_key: apiKey,
    query,
  });

  for (const key of booleanParams) {
    const value = parseBoolean(searchParams.get(key));
    if (value !== null) params.set(key, String(value));
  }

  for (const key of stringParams) {
    const value = searchParams.get(key);
    if (value) params.set(key, value);
  }

  for (const key of numberParams) {
    const parsed = parseNumber(searchParams.get(key));
    if (parsed !== null) params.set(key, String(parsed));
  }

  try {
    const response = await fetch(`${SCRAPINGBEE_SEARCH_API}?${params.toString()}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    const payload = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: payload?.message || "ScrapingBee search request failed." },
        { status: response.status }
      );
    }

    return NextResponse.json(payload);
  } catch (error) {
    console.error("ScrapingBee search fetch failed", error);
    return NextResponse.json(
      { error: "Unexpected server error while contacting ScrapingBee." },
      { status: 500 }
    );
  }
}

