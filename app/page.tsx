"use client";

import { FormEvent, useMemo, useState } from "react";

// --- Types ---
type Review = {
  title?: string;
  rating?: number;
  content?: string;
  author?: string;
  date?: string;
  verified_purchase?: boolean;
};

type ProductResponse = {
  asin: string;
  title?: string;
  rating?: number;
  reviews_count?: number;
  reviews: Review[];
  price?: number;
  currency?: string;
  url?: string;
  product_overview?: { title?: string; description?: string }[];
  images?: string[];
  main_image?: string;
};

type SearchProduct = {
  asin?: string;
  title?: string;
  price?: number;
  highest_price?: number;
  currency?: string;
  rating?: number;
  reviews_count?: number;
  url?: string;
  url_image?: string;
  is_prime?: boolean;
  sales_volume?: string;
};

type SearchResponse = {
  page?: number;
  products_count?: number;
  products?: SearchProduct[];
  url?: string;
};

// --- Components ---

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          className={`h-4 w-4 ${
            star <= Math.round(rating) ? "text-amber-400 fill-amber-400" : "text-slate-200 fill-slate-200"
          }`}
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

function Badge({ children, color = "blue" }: { children: React.ReactNode, color?: "blue" | "green" | "amber" | "gray" }) {
  const styles = {
    blue: "bg-blue-100 text-blue-700 border-blue-200",
    green: "bg-emerald-100 text-emerald-700 border-emerald-200",
    amber: "bg-amber-100 text-amber-700 border-amber-200",
    gray: "bg-slate-100 text-slate-600 border-slate-200",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[color]}`}>
      {children}
    </span>
  );
}

function InputGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
        {label}
      </label>
      {children}
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-100 bg-white p-3 shadow-sm transition hover:border-slate-300">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <div className="relative inline-flex items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <div className="h-5 w-9 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition-all after:content-[''] peer-checked:bg-indigo-600 peer-checked:after:translate-x-full peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-500/20"></div>
      </div>
    </label>
  );
}

export default function Home() {
  // State
  const [asin, setAsin] = useState("B0DPDRNSXV");
  const [country, setCountry] = useState("us");
  const [domain, setDomain] = useState("com");
  const [device, setDevice] = useState("desktop");
  const [language, setLanguage] = useState("");
  const [currency, setCurrency] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [lightRequest, setLightRequest] = useState(false);
  const [addHtml, setAddHtml] = useState(false);
  const [screenshot, setScreenshot] = useState(false);
  const [autoselectVariant, setAutoselectVariant] = useState(false);

  const [mode, setMode] = useState<"reviews" | "search">("search");
  const [productData, setProductData] = useState<ProductResponse | null>(null);
  const [searchData, setSearchData] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [reviewLoadingAsin, setReviewLoadingAsin] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("iphone 16");
  const [pages, setPages] = useState(1);
  const [startPage, setStartPage] = useState(1);
  const [sortBy, setSortBy] = useState("");

  const buildCommonParams = () => {
    const params = new URLSearchParams();
    if (country.trim()) params.set("country", country.trim());
    if (domain.trim()) params.set("domain", domain.trim());
    if (device.trim()) params.set("device", device.trim());
    if (language.trim()) params.set("language", language.trim());
    if (currency.trim()) params.set("currency", currency.trim());
    if (zipCode.trim()) params.set("zip_code", zipCode.trim());
    params.set("light_request", String(lightRequest));
    if (addHtml) params.set("add_html", "true");
    if (screenshot) params.set("screenshot", "true");
    if (autoselectVariant) params.set("autoselect_variant", "true");
    return params;
  };

  const fetchReviews = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setProductData(null);
    setSearchData(null);

    try {
      const params = buildCommonParams();
      params.set("asin", asin.trim());
      const response = await fetch(`/api/reviews?${params.toString()}`);
      const body = await response.json();

      if (!response.ok) {
        setError(body?.error || "Failed to fetch reviews.");
        return;
      }

      setProductData(body);
    } catch (err) {
      setError("Unexpected error while fetching reviews.");
    } finally {
      setLoading(false);
    }
  };

  const fetchReviewsForAsin = async (asinValue: string) => {
    setReviewLoadingAsin(asinValue);
    setError(null);
    setProductData(null);
    try {
      const params = buildCommonParams();
      params.set("asin", asinValue.trim());
      const response = await fetch(`/api/reviews?${params.toString()}`);
      const body = await response.json();
      if (!response.ok) {
        setError(body?.error || "Failed to fetch reviews.");
        return;
      }
      setProductData(body);
      setMode("reviews");
      setAsin(asinValue);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError("Unexpected error while fetching reviews.");
    } finally {
      setReviewLoadingAsin(null);
    }
  };

  const fetchSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setProductData(null);
    setSearchData(null);

    try {
      const params = buildCommonParams();
      params.set("query", searchQuery.trim());
      if (pages) params.set("pages", String(pages));
      if (startPage) params.set("start_page", String(startPage));
      if (sortBy.trim()) params.set("sort_by", sortBy.trim());

      const response = await fetch(`/api/search?${params.toString()}`);
      const body = await response.json();

      if (!response.ok) {
        setError(body?.error || "Failed to fetch search results.");
        return;
      }

      setSearchData(body);
    } catch (err) {
      setError("Unexpected error while fetching search results.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        
        {/* Navbar */}
        <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-black tracking-tight text-slate-900">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/20">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </span>
              Amazon Scout
            </h1>
            <p className="mt-1 text-sm text-slate-500">Powered by ScrapingBee API</p>
          </div>

          {/* <div className="flex rounded-lg bg-white p-1.5 shadow-sm ring-1 ring-slate-200">
            <button
              onClick={() => setMode("reviews")}
              className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-all ${
                mode === "reviews"
                  ? "bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-200"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span>Product & Reviews</span>
            </button>
            <button
              onClick={() => setMode("search")}
              className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-all ${
                mode === "search"
                  ? "bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-200"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span>Search</span>
            </button>
          </div> */}
        </div>

        <div className="grid gap-8 lg:grid-cols-[320px,1fr]">
          {/* Controls Sidebar */}
          <aside className="h-fit space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                {mode === "reviews" ? "Configuration" : "Search Filters"}
              </h2>
            </div>
            
            <form onSubmit={mode === "reviews" ? fetchReviews : fetchSearch} className="space-y-6">
              {mode === "reviews" ? (
                <InputGroup label="Product ASIN">
                  <input
                    value={asin}
                    onChange={(e) => setAsin(e.target.value)}
                    placeholder="B08N5WRWNW"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                    required
                  />
                </InputGroup>
              ) : (
                <InputGroup label="Search Query">
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Laptop, iPhone, etc."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                    required
                  />
                </InputGroup>
              )}

              <div className="grid grid-cols-2 gap-3">
                <InputGroup label="Country">
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10"
                  >
                    <option value="us">US</option>
                    <option value="uk">UK</option>
                    <option value="de">Germany</option>
                    <option value="fr">France</option>
                    <option value="it">Italy</option>
                    <option value="es">Spain</option>
                    <option value="jp">Japan</option>
                  </select>
                </InputGroup>
                <InputGroup label="Domain">
                   <input
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="com"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10"
                  />
                </InputGroup>
              </div>

              <details className="group">
                <summary className="flex cursor-pointer select-none items-center gap-2 text-sm font-semibold text-slate-500 hover:text-indigo-600">
                  <span className="transition group-open:rotate-90">▶</span>
                  Advanced Options
                </summary>
                <div className="mt-4 space-y-5 border-l-2 border-slate-100 pl-4">
                  <InputGroup label="Device">
                    <div className="flex rounded-lg bg-slate-100 p-1">
                      {["desktop", "mobile", "tablet"].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDevice(d)}
                          className={`flex-1 rounded-md py-1.5 text-xs font-semibold capitalize transition ${
                            device === d ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </InputGroup>

                  {mode === "search" && (
                     <div className="grid grid-cols-2 gap-3">
                        <InputGroup label="Pages">
                          <input type="number" min={1} value={pages} onChange={(e) => setPages(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                        </InputGroup>
                        <InputGroup label="Start Page">
                          <input type="number" min={1} value={startPage} onChange={(e) => setStartPage(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                        </InputGroup>
                     </div>
                  )}

                  <div className="space-y-2">
                     <Toggle label="Light Request" checked={lightRequest} onChange={setLightRequest} />
                     <Toggle label="Include HTML" checked={addHtml} onChange={setAddHtml} />
                     <Toggle label="Screenshot" checked={screenshot} onChange={setScreenshot} />
                  </div>
                </div>
              </details>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 hover:shadow-indigo-600/30 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none disabled:translate-y-0"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </span>
                ) : (
                  mode === "reviews" ? "Analyze Product" : "Run Search"
                )}
              </button>
            </form>
          </aside>

          {/* Results Area */}
          <main className="space-y-8">
            {error && (
              <div className="rounded-xl border border-rose-100 bg-rose-50 p-4 text-rose-700 shadow-sm">
                <p className="flex items-center gap-2 font-semibold">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  Request Failed
                </p>
                <p className="mt-1 text-sm opacity-90">{error}</p>
              </div>
            )}

            {!loading && !productData && !searchData && !error && (
               <div className="flex h-96 flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-slate-50/50">
                 <div className="flex h-20 w-20 items-center justify-center rounded-full bg-indigo-50 text-indigo-200">
                    <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                 </div>
                 <h3 className="mt-6 text-xl font-bold text-slate-900">Ready to Explore</h3>
                 <p className="max-w-xs text-center text-slate-500 mt-2">Enter an ASIN or search keywords to fetch real-time Amazon data.</p>
               </div>
            )}

            {/* Product & Reviews View */}
            {productData && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <button
                  onClick={() => {
                    setProductData(null);
                    setMode("search");
                  }}
                  className="mb-6 flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-indigo-600"
                >
                  ← Back to Search
                </button>

                {/* Hero Product Card */}
                <div className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-200/50 ring-1 ring-slate-100">
                  <div className="grid md:grid-cols-[300px,1fr]">
                    <div className="flex items-center justify-center bg-white p-8">
                       {/* If we had a main_image from API, render it. Using placeholder/API data if available */}
                       {productData.main_image || productData.reviews.length > 0 ? (
                           // Just a placeholder icon if no image, or the first image if we scrape it
                           <div className="text-center">
                             <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full bg-slate-50 text-4xl">📦</div>
                             <p className="mt-4 text-xs font-mono text-slate-400">{productData.asin}</p>
                           </div>
                       ) : null}
                    </div>
                    <div className="flex flex-col justify-center border-l border-slate-100 bg-white p-8">
                       <div className="mb-2 flex items-center gap-2">
                         <Badge color="blue">Product</Badge>
                         {productData.reviews_count ? <Badge color="gray">{productData.reviews_count} reviews</Badge> : null}
                       </div>
                       <h2 className="text-2xl font-bold leading-tight text-slate-900">{productData.title || "Unknown Product"}</h2>
                       
                       <div className="mt-6 flex flex-wrap items-end gap-6">
                          <div>
                            <p className="text-sm font-medium text-slate-400">Current Price</p>
                            <p className="text-3xl font-bold text-slate-900">
                              {productData.price ? `${productData.price} ${productData.currency ?? ""}` : "N/A"}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-400">Rating</p>
                            <div className="flex items-center gap-2">
                              <span className="text-2xl font-bold text-slate-900">{productData.rating?.toFixed(1) ?? "-"}</span>
                              <StarRating rating={productData.rating || 0} />
                            </div>
                          </div>
                       </div>

                       <div className="mt-8 flex gap-3">
                         {productData.url && (
                           <a
                             href={productData.url}
                             target="_blank"
                             rel="noreferrer"
                             className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
                           >
                             Buy on Amazon
                           </a>
                         )}
                       </div>
                    </div>
                  </div>
                  
                  {/* Overview Grid */}
                  {productData.product_overview && productData.product_overview.length > 0 && (
                    <div className="border-t border-slate-100 bg-slate-50/50 p-6">
                      <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">Specifications</h3>
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                        {productData.product_overview.map((item, idx) => (
                          <div key={idx} className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-100">
                            <p className="text-xs font-medium text-slate-400">{item.title}</p>
                            <p className="text-sm font-semibold text-slate-700 line-clamp-2" title={item.description}>{item.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Reviews Grid */}
                <div className="mt-10">
                  <div className="mb-6 flex items-center justify-between">
                    <h3 className="text-xl font-bold text-slate-900">Recent Reviews</h3>
                  </div>

                  {productData.reviews.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-12 text-center">
                       <p className="text-slate-500">No reviews found. Try disabling "Light Request" to force full JS rendering.</p>
                    </div>
                  ) : (
                    <div className="grid gap-6 md:grid-cols-2">
                      {productData.reviews.map((review, idx) => (
                        <div key={idx} className="group flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md hover:ring-indigo-500/30">
                           <div>
                             <div className="mb-4 flex items-center justify-between">
                                <StarRating rating={review.rating || 0} />
                                <span className="text-xs text-slate-400">{review.date}</span>
                             </div>
                             <h4 className="font-bold text-slate-900">{review.title}</h4>
                             <p className="mt-3 text-sm leading-relaxed text-slate-600">
                               {review.content}
                             </p>
                           </div>
                           <div className="mt-6 flex items-center gap-3 border-t border-slate-50 pt-4">
                              <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-600">
                                 {review.author?.[0]?.toUpperCase() ?? "U"}
                              </div>
                              <div className="flex flex-col">
                                <span className="text-xs font-bold text-slate-900">{review.author || "Amazon Customer"}</span>
                                <span className="text-[10px] uppercase tracking-wide text-slate-400">Verified Purchase</span>
                              </div>
                           </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Search Results View */}
            {searchData && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="mb-6 flex items-center justify-between">
                   <h3 className="text-xl font-bold text-slate-900">
                     Results for "{searchQuery}"
                     <span className="ml-3 rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">{searchData.products_count} items</span>
                   </h3>
                </div>

                {searchData.products && searchData.products.length > 0 ? (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {searchData.products.map((product, idx) => (
                      <div key={idx} className="group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/50">
                        {/* Image Area */}
                        <div className="aspect-[4/3] w-full bg-slate-50 p-6 flex items-center justify-center">
                           {product.url_image ? (
                             // eslint-disable-next-line @next/next/no-img-element
                             <img 
                               src={product.url_image} 
                               alt={product.title} 
                               className="h-full w-full object-contain mix-blend-multiply" 
                             />
                           ) : (
                             <span className="text-4xl">📦</span>
                           )}
                           {product.is_prime && (
                             <div className="absolute top-4 right-4 rounded-full bg-[#00A8E1] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                               prime
                             </div>
                           )}
                        </div>

                        {/* Content */}
                        <div className="flex flex-1 flex-col p-5">
                           <h4 className="line-clamp-2 text-sm font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
                             {product.title}
                           </h4>
                           
                           <div className="mt-auto space-y-3">
                             <div className="flex items-end gap-2">
                               <span className="text-lg font-bold text-slate-900">
                                 {product.price ? `${product.price}` : "N/A"}
                                 {product.currency && <span className="text-xs font-medium text-slate-500 ml-1">{product.currency}</span>}
                               </span>
                             </div>
                             
                             <div className="flex items-center gap-2 text-xs">
                               <StarRating rating={product.rating || 0} />
                               <span className="text-slate-500">({product.reviews_count})</span>
                             </div>

                             <div className="grid grid-cols-2 gap-2 pt-2">
                               {product.asin && (
                                 <button
                                   onClick={() => fetchReviewsForAsin(product.asin!)}
                                   disabled={reviewLoadingAsin === product.asin}
                                   className="flex items-center justify-center rounded-lg bg-indigo-50 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
                                 >
                                   {reviewLoadingAsin === product.asin ? "Loading..." : "View Reviews"}
                                 </button>
                               )}
                               {product.url && (
                                 <a
                                   href={`https://www.amazon.${domain}${product.url}`}
                                   target="_blank"
                                   rel="noreferrer"
                                   className="flex items-center justify-center rounded-lg border border-slate-200 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                                 >
                                   Amazon ↗
                                 </a>
                               )}
                             </div>
                           </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-20 text-center">
                    <p className="text-slate-500">No products found. Try changing filters or query.</p>
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
