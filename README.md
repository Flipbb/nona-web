# Nona MVP Universal Search

## Setup

1. Copy env template:

```bash
cp .env.local.example .env.local
```

2. Fill `.env.local` with affiliate credentials:

- `WALMART_API_KEY` and/or `WALMART_ACCESS_TOKEN`
- `CJ_API_KEY`
- Optional Amazon PA-API fields (provider is stubbed and disabled unless set)

3. Start dev:

```bash
npm run dev
```

## Search API

`GET /api/search?q=stroller&limit=24`

Response:

- `query`
- `items` (`Product[]` normalized across providers)
- `providers` (status map per provider)
- `cached` (in-memory cache hit)
