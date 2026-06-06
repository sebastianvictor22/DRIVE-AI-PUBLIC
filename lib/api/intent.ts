import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { apiRequest } from "@/lib/api/request";
import { checkAndTrackUsage } from "@/lib/api/usageTracker";

export type IntentAction =
  | "search_place"
  | "navigate_home"
  | "navigate_address"
  | "find_category"
  | "unknown";

export type ParsedIntent = {
  action: IntentAction;
  query: string | null;
  places_type: string | null;
  proximity: "nearest" | "nearby" | null;
  location_hint: string | null;
  spoken_response: string;
};

type IntentResponse = {
  intent?: ParsedIntent;
  error?: string;
};

export async function parseIntent(
  transcript: string,
  source: "voice" | "text",
): Promise<ParsedIntent> {
  await checkAndTrackUsage("intent");

  return apiRequest("intent", async () => {
    const { data, error } = await supabase.functions.invoke<IntentResponse>(
      "parse-intent",
      { body: { transcript, source } },
    );

    if (error) {
      if (error instanceof FunctionsHttpError) {
        const details = await error.context.clone().json().catch(() => null);
        const message =
          typeof details?.error === "string"
            ? details.error
            : `Intent parsing failed with HTTP ${error.context.status}.`;
        throw new Error(message);
      }
      throw new Error(error.message);
    }

    if (!data?.intent) {
      throw new Error(data?.error ?? "No intent returned.");
    }

    return data.intent;
  });
}
