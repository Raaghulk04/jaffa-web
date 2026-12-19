# Deploy the Jaffa frontend on Railway

The frontend runs as a Railway Static Website in the same project as the existing Python backend. The browser calls the backend's public HTTPS URL. Railway static routing does not support external API proxies, so the API must allow the frontend origin through CORS.

## 1. Publish the prepared frontend changes

From `/home/raaghul/projects/jaffa-web`, review the diff, commit the deployment changes, and push them to the GitHub repository connected to Railway:

```bash
git diff
git add jaffa-frontend/api/config.ts jaffa-frontend/api/matches.ts jaffa-frontend/api/simulations.ts jaffa-frontend/vite.config.ts jaffa-frontend/public/_redirects jaffa-frontend/README.md deploy/railway-frontend.md deploy/railway-backend-cors.patch
git commit -m "Configure Railway static frontend deployment"
git push
```

## 2. Create a Website inside the existing Railway project

Open the project containing `jaffa-api`. Select **Create → Website**, connect GitHub if prompted, and select `Raaghulk04/jaffa-web` and the branch containing the changes above.

Configure the Website's settings:

| Setting | Value |
| --- | --- |
| Root directory | `/jaffa-frontend` |
| Build command | `npm run build` |
| Website type | Static site |
| Output directory | `dist` |
| Fallback file | `index.html` |
| Start command | Leave empty |

If Railway starts a deployment before these settings are entered, configure them and redeploy. Name this Website `jaffa-web` to distinguish it from the API service.

## 3. Set the public backend URL and deploy

On the **jaffa-web Website**, open **Variables** and add:

```text
VITE_API_URL=https://jaffa-api-production-bc3843f8.up.railway.app
```

Apply staged changes and deploy or redeploy the Website. This value is embedded during the frontend build. It is a public URL, not a secret.

Railway Websites automatically provide an HTTPS `*.up.railway.app` address. Copy the frontend address, with no trailing slash or page path. Match data will require the backend CORS step below.

## 4. Allow the frontend origin on the backend

The existing upload directory `/tmp/jaffa-railway-7l6xztj4` has been updated to read the `JAFFA_ALLOWED_ORIGINS` environment variable. This is a local prepared change, not a change to the live backend until redeployed.

On the **jaffa-api backend service**, open **Variables** and add:

```text
JAFFA_ALLOWED_ORIGINS=https://YOUR-FRONTEND.up.railway.app
```

Replace the example with the exact frontend HTTPS address. Comma-separated origins are supported if previews or another frontend are needed later. Only GET and POST are allowed; the middleware handles browser OPTIONS preflights.

Upload the updated backend copy:

```bash
cd /tmp/jaffa-railway-7l6xztj4
railway status
railway up
```

Check that `railway status` names the existing backend service before uploading. The directory was linked when the backend was first deployed. If the link has been removed, run `railway link` and select the existing project, production environment, and `jaffa-api` service.

To preserve the CORS change in the original backend repository for future deployments, review and apply the included patch there:

```bash
git -C /home/raaghul/projects/jaffa apply --check /home/raaghul/projects/jaffa-web/deploy/railway-backend-cors.patch
git -C /home/raaghul/projects/jaffa apply /home/raaghul/projects/jaffa-web/deploy/railway-backend-cors.patch
```

The `/tmp` directory is temporary; retain the model checkpoint and match database in their original backed-up location when recreating the upload directory.

## 5. Verify the result

Open the frontend URL, confirm the match list loads, open a match, and refresh the match page. Run a small simulation. If the backend has slept, its first request can fail while it wakes; use Retry on the match list or reload after startup, and inspect Railway logs if it continues failing. The frontend does not currently automatically retry all cold-start failures.

For browser CORS errors, confirm the backend origin variable exactly matches the frontend address and that the updated Python code was deployed. For frontend API 404s, confirm `VITE_API_URL` was set on the Website before its latest build.

Confirm the Website is listed as static with no running container. Static frontend hosting is free; backend requests still consume the backend plan allowance.

References: [Railway Websites](https://docs.railway.com/websites), [FastAPI CORS](https://fastapi.tiangolo.com/tutorial/cors/).
