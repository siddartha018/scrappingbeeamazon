# Amazon Reviews with ScrapingBee

This app fetches Amazon product details and reviews through the ScrapingBee Amazon product endpoint and renders them in a simple UI.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` and add your ScrapingBee key (keep it private):
   ```bash
   SCRAPINGBEE_API_KEY=your_key_here
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Open http://localhost:3000 and enter an ASIN (for example, `B0DPDRNSXV`) to fetch product data and reviews.

## API

`GET /api/reviews?asin=<ASIN>&country=<code>&light_request=false`
- Proxies ScrapingBee product endpoint with defaults tuned for reviews (light_request=false). Supports product params: add_html, autoselect_variant, light_request, screenshot, url, country, currency, device, domain, language, zip_code.

`GET /api/product?asin=<ASIN>[&light_request=false]`
- Generic product proxy that returns the full ScrapingBee payload. Same optional params as above.

`GET /api/search?query=<term>[&pages=1&start_page=1]`
- Proxies ScrapingBee Amazon search. Optional params: add_html, light_request, screenshot, autoselect_variant, country, currency, device, domain, language, zip_code, category_id, merchant_id, sort_by, pages, start_page.
