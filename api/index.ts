import { createApp } from '../src/app';
import { fallbackAir, fallbackGeocoder } from '../src/features/air-quality/providers/fallback';
import { openMeteoAir } from '../src/features/air-quality/providers/open-meteo-air';
import { openMeteoGeocoder } from '../src/features/air-quality/providers/open-meteo-geocoder';
import { typicalAir } from '../src/features/air-quality/providers/typical-air';
import { typicalGeocoder } from '../src/features/air-quality/providers/typical-geocoder';
import { fallbackPlanGenerator } from '../src/features/assistant/generators/fallback';
import { rulePlanGenerator } from '../src/features/assistant/generators/rules';
import { nvidia } from '../src/features/assistant/nvidia';
import { modelPlanGenerator, modelSources } from '../src/features/assistant/service';
import { systemClock } from '../src/lib/clock';
import { consoleLogger } from '../src/lib/logger';
import type { HttpGet, HttpPost } from '../src/lib/ports';

const httpGet: HttpGet = (url, signal) =>
  fetch(url, { signal, headers: { accept: 'application/json' } });
const httpPost: HttpPost = (url, init) => fetch(url, { method: 'POST', ...init });

const key = process.env.NVIDIA_API_KEY;
const generator = key
  ? fallbackPlanGenerator(
      modelPlanGenerator(modelSources(nvidia(httpPost, key), nvidia(httpPost, key)), consoleLogger),
      rulePlanGenerator,
      consoleLogger,
    )
  : rulePlanGenerator;

const app = createApp({
  geocoder: fallbackGeocoder(openMeteoGeocoder(httpGet), typicalGeocoder, consoleLogger),
  air: fallbackAir(openMeteoAir(httpGet), typicalAir(systemClock), consoleLogger),
  generator,
  limiter: { allow: async () => true },
  assets: { fetch: async () => new Response(null, { status: 404 }) },
  logger: consoleLogger,
});

export const config = {
  runtime: 'edge',
};

export default function handler(request: Request) {
  return app.fetch(request);
}
