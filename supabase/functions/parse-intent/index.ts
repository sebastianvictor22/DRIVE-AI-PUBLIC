import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const DAILY_LIMIT = 50;
const GEMINI_MODEL = "gemini-2.5-flash-lite";

type IntentAction =
  | "search_place"
  | "navigate_home"
  | "navigate_address"
  | "find_category"
  | "unknown";

interface ParsedIntent {
  action: IntentAction;
  query: string | null;
  places_type: string | null;
  proximity: "nearest" | "nearby" | null;
  location_hint: string | null;
  spoken_response: string;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function buildPrompt(transcript: string): string {
  return `You are a navigation assistant intent parser. Parse the following user message and return ONLY valid JSON with no markdown wrapping.

User message: "${transcript}"

Return exactly this JSON structure:
{
  "action": "search_place" | "navigate_home" | "navigate_address" | "find_category" | "unknown",
  "query": string | null,
  "places_type": string | null,
  "proximity": "nearest" | "nearby" | null,
  "location_hint": string | null,
  "spoken_response": string
}

action definitions:
- "search_place": user wants to navigate to a specific named place (e.g. "take me to McDonald's", "go to the airport")
- "navigate_home": user wants to go home (e.g. "take me home", "drive home")
- "navigate_address": user provides a specific street address
- "find_category": user wants to find a category of place nearby (e.g. "find coffee", "gas station near me")
- "unknown": intent is unclear or not navigation-related

query: the specific place name, category, or address. null if not applicable.
places_type: only for "find_category" — a Google Places API type string for a pure, unqualified category. Set to null if the query has any qualifier such as adjectives, sub-cuisine, or quality signals (e.g. "good", "cheap", "Italian", "sushi", "fancy"). Common values: "cafe", "restaurant", "fast_food_restaurant", "pizza_restaurant", "hamburger_restaurant", "gas_station", "pharmacy", "grocery_store", "parking", "bar", "gym", "hotel", "hospital", "bank", "shopping_mall", "convenience_store", "movie_theater", "car_wash". null for all other actions.
proximity: "nearest" if the user says "nearest", "closest", or "the nearest". "nearby" if the user says "near me", "nearby", or "close by". null otherwise.
location_hint: any location context the user mentioned (e.g. "near the park", "in downtown"). null if none.
spoken_response: a short, friendly 1-sentence confirmation to read aloud to the driver.`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  if (Deno.env.get("INTENT_PARSING_ENABLED") !== "true") {
    return jsonResponse({ error: "Intent parsing is disabled." }, 403);
  }

  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  if (!geminiKey) {
    return jsonResponse({ error: "Missing GEMINI_API_KEY." }, 500);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return jsonResponse({ error: "Missing authorization." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  const userToken = authHeader.replace("Bearer ", "");
  const {
    data: { user },
    error: authError,
  } = await adminClient.auth.getUser(userToken);
  if (authError || !user) {
    return jsonResponse({ error: "Unauthorized." }, 401);
  }
  const userId = user.id;

  // Rate limit: check today's call count. Non-blocking if commands table doesn't exist yet.
  try {
    const today = new Date().toISOString().split("T")[0];
    const { count, error: countError } = await adminClient
      .from("commands")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", `${today}T00:00:00.000Z`);

    if (!countError && typeof count === "number" && count >= DAILY_LIMIT) {
      return jsonResponse(
        {
          error: `Daily limit of ${DAILY_LIMIT} requests reached. Try again tomorrow.`,
        },
        429,
      );
    }
  } catch {
    // commands table doesn't exist yet — allow through
  }

  let body: { transcript?: unknown; source?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body." }, 400);
  }

  const { transcript, source } = body;
  if (typeof transcript !== "string" || !transcript.trim()) {
    return jsonResponse({ error: "transcript is required." }, 400);
  }
  if (source !== "voice" && source !== "text") {
    return jsonResponse({ error: "source must be 'voice' or 'text'." }, 400);
  }

  const startMs = Date.now();
  let parsedIntent: ParsedIntent | null = null;
  let success = false;
  let errorMessage: string | null = null;

  try {
    const geminiController = new AbortController();
    const geminiTimeout = setTimeout(() => geminiController.abort(), 10_000);

    let geminiRes: Response;
    try {
      geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: buildPrompt(transcript) }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.1,
              maxOutputTokens: 300,
            },
          }),
          signal: geminiController.signal,
        },
      );
    } finally {
      clearTimeout(geminiTimeout);
    }

    const geminiData = await geminiRes.json();

    if (!geminiRes.ok) {
      throw new Error(
        geminiData?.error?.message ?? "Gemini API request failed.",
      );
    }

    const raw: string =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    parsedIntent = JSON.parse(raw) as ParsedIntent;
    success = true;
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    errorMessage = aborted
      ? "Gemini request timed out."
      : err instanceof Error
        ? err.message
        : "Unknown error.";
  }

  const latencyMs = Date.now() - startMs;

  // Log to commands table — non-blocking, best-effort
  adminClient
    .from("commands")
    .insert({
      user_id: userId,
      raw_transcript: transcript,
      parsed_intent: parsedIntent,
      source,
      latency_ms: latencyMs,
      success,
      error_message: errorMessage,
    })
    .then(() => {})
    .catch(() => {});

  if (!success || !parsedIntent) {
    return jsonResponse(
      { error: errorMessage ?? "Intent parsing failed." },
      500,
    );
  }

  return jsonResponse({ intent: parsedIntent });
});
