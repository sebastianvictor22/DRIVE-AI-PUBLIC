const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type AudioFormat = "wav" | "amr" | "webm_opus" | "unknown";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function getRecognitionConfig(format: AudioFormat) {
  const baseConfig = {
    languageCode: "en-US",
    alternativeLanguageCodes: ["ro-RO"],
    enableAutomaticPunctuation: true,
    model: "latest_short",
  };

  if (format === "amr") {
    return {
      ...baseConfig,
      encoding: "AMR",
      sampleRateHertz: 8000,
    };
  }

  if (format === "webm_opus") {
    return {
      ...baseConfig,
      encoding: "WEBM_OPUS",
      sampleRateHertz: 48000,
    };
  }

  return {
    ...baseConfig,
    encoding: "LINEAR16",
    sampleRateHertz: 16000,
    audioChannelCount: 1,
  };
}

function getTranscript(data: any) {
  const alternatives = data?.results
    ?.flatMap((result: any) => result.alternatives ?? [])
    ?.filter((alternative: any) => typeof alternative.transcript === "string");

  return alternatives?.map((alternative: any) => alternative.transcript.trim()).join(" ").trim() ?? "";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  if (Deno.env.get("TRANSCRIPTION_ENABLED") !== "true") {
    return jsonResponse({ error: "Transcription is disabled." }, 403);
  }

  const googleApiKey = Deno.env.get("GOOGLE_CLOUD_API_KEY");
  if (!googleApiKey) {
    return jsonResponse({ error: "Missing GOOGLE_CLOUD_API_KEY." }, 500);
  }

  const formData = await req.formData();
  const audioFile = formData.get("audio");
  const format = (formData.get("format")?.toString() ?? "unknown") as AudioFormat;

  if (!(audioFile instanceof File)) {
    return jsonResponse({ error: "Missing audio file." }, 400);
  }

  if (audioFile.size > 10 * 1024 * 1024) {
    return jsonResponse({ error: "Audio file is too large." }, 413);
  }

  const audioBytes = new Uint8Array(await audioFile.arrayBuffer());
  let binary = "";
  for (let i = 0; i < audioBytes.length; i += 1) {
    binary += String.fromCharCode(audioBytes[i]);
  }

  const sttController = new AbortController();
  const sttTimeout = setTimeout(() => sttController.abort(), 10_000);

  let response: Response;
  try {
    response = await fetch(
      `https://speech.googleapis.com/v1/speech:recognize?key=${googleApiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config: getRecognitionConfig(format),
          audio: { content: btoa(binary) },
        }),
        signal: sttController.signal,
      },
    );
  } catch (err: unknown) {
    clearTimeout(sttTimeout);
    const aborted = err instanceof Error && err.name === "AbortError";
    return jsonResponse({ error: aborted ? "Speech-to-Text request timed out." : "Network error reaching Speech-to-Text." }, 504);
  }
  clearTimeout(sttTimeout);

  const data = await response.json();

  if (!response.ok) {
    return jsonResponse(
      { error: data?.error?.message ?? "Google Speech-to-Text request failed." },
      response.status,
    );
  }

  const transcript = getTranscript(data);
  if (!transcript) {
    return jsonResponse({ error: "No speech recognized." }, 422);
  }

  return jsonResponse({ transcript });
});
