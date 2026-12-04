#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# LIFORA — Production Deployment Script for Google Cloud Run
# Jalankan di Google Cloud Shell (https://shell.cloud.google.com) atau terminal
# lokal yang sudah login `gcloud auth login` dengan akun pemilik proyek GCP.
#
# Opsional:
#   export CLOUD_RUN_SERVICE_ACCOUNT="sa-lifora@rapid-glazing-plvvl.iam.gserviceaccount.com"
#   (jika ingin menggunakan custom runtime service account selain default)
# ==============================================================================

PROJECT_ID="${PROJECT_ID:-rapid-glazing-plvvl}"
SERVICE_NAME="${SERVICE_NAME:-lifora-prod}"
REGION="${REGION:-asia-east1}"
SECRET_NAME="${SECRET_NAME:-GEMINI_API_KEY}"
CLOUD_RUN_SERVICE_ACCOUNT="${CLOUD_RUN_SERVICE_ACCOUNT:-}"

echo "==> [1/7] Memverifikasi proyek Google Cloud: ${PROJECT_ID}"
gcloud config set project "${PROJECT_ID}"
PROJECT_NUMBER="$(gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)')"
if [[ -z "${PROJECT_NUMBER}" ]]; then
  echo "ERROR: Proyek ${PROJECT_ID} tidak ditemukan atau akun Anda tidak memiliki akses."
  exit 1
fi
echo "    Project Number: ${PROJECT_NUMBER}"

echo "==> [2/7] Mengaktifkan API wajib (Cloud Run, Cloud Build, Artifact Registry, Secret Manager)"
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  --project="${PROJECT_ID}"

echo "==> [3/7] Memastikan secret ${SECRET_NAME} tersedia & menentukan runtime service account Cloud Run"
if ! gcloud secrets describe "${SECRET_NAME}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  if [[ -z "${GEMINI_API_KEY:-}" ]]; then
    echo "ERROR: Secret '${SECRET_NAME}' belum ada di Secret Manager dan variabel GEMINI_API_KEY belum diisi."
    echo "Jalankan: export GEMINI_API_KEY='<API_KEY_GEMINI_ANDA>' lalu ulangi script ini."
    exit 1
  fi
  printf '%s' "${GEMINI_API_KEY}" | gcloud secrets create "${SECRET_NAME}" \
    --data-file=- \
    --replication-policy="automatic" \
    --project="${PROJECT_ID}"
  echo "    Secret ${SECRET_NAME} berhasil dibuat."
else
  echo "    Secret ${SECRET_NAME} sudah ada di Secret Manager."
fi

# Tentukan runtime service account yang sebenarnya (prioritas: override env -> SA layanan Cloud Run eksisting -> default compute SA)
EXISTING_SA="$(gcloud run services describe "${SERVICE_NAME}" \
  --region "${REGION}" \
  --project "${PROJECT_ID}" \
  --format='value(spec.template.spec.serviceAccountName)' 2>/dev/null || true)"

if [[ -n "${CLOUD_RUN_SERVICE_ACCOUNT}" ]]; then
  RUNTIME_SA="${CLOUD_RUN_SERVICE_ACCOUNT}"
  echo "    Menggunakan runtime service account dari CLOUD_RUN_SERVICE_ACCOUNT: ${RUNTIME_SA}"
elif [[ -n "${EXISTING_SA}" ]]; then
  RUNTIME_SA="${EXISTING_SA}"
  echo "    Menggunakan runtime service account eksisting dari layanan '${SERVICE_NAME}': ${RUNTIME_SA}"
else
  RUNTIME_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
  echo "    Layanan belum ada & CLOUD_RUN_SERVICE_ACCOUNT kosong; menggunakan default compute SA: ${RUNTIME_SA}"
fi

gcloud secrets add-iam-policy-binding "${SECRET_NAME}" \
  --member="serviceAccount:${RUNTIME_SA}" \
  --role="roles/secretmanager.secretAccessor" \
  --project="${PROJECT_ID}" >/dev/null
echo "    Izin roles/secretmanager.secretAccessor diberikan ke: ${RUNTIME_SA}"

echo "==> [4/7] Men-deploy layanan Cloud Run '${SERVICE_NAME}' di region '${REGION}' dari Dockerfile"
DEPLOY_ARGS=(
  run deploy "${SERVICE_NAME}"
  --source .
  --region "${REGION}"
  --platform managed
  --allow-unauthenticated
  --port 8080
  --set-env-vars "^@^NODE_ENV=production@ALLOWED_ORIGINS=https://localhost,capacitor://localhost"
  --set-secrets "GEMINI_API_KEY=${SECRET_NAME}:latest"
  --project "${PROJECT_ID}"
)
if [[ -n "${CLOUD_RUN_SERVICE_ACCOUNT}" ]]; then
  DEPLOY_ARGS+=(--service-account "${CLOUD_RUN_SERVICE_ACCOUNT}")
fi
gcloud "${DEPLOY_ARGS[@]}"

# Pastikan service account aktual pada revisi yang baru ter-deploy juga memiliki izin Secret Manager
DEPLOYED_SA="$(gcloud run services describe "${SERVICE_NAME}" \
  --region "${REGION}" \
  --project "${PROJECT_ID}" \
  --format='value(spec.template.spec.serviceAccountName)' 2>/dev/null || true)"
if [[ -n "${DEPLOYED_SA}" && "${DEPLOYED_SA}" != "${RUNTIME_SA}" ]]; then
  echo "    Terdeteksi runtime SA aktual berbeda (${DEPLOYED_SA}); menambahkan izin Secret Manager..."
  gcloud secrets add-iam-policy-binding "${SECRET_NAME}" \
    --member="serviceAccount:${DEPLOYED_SA}" \
    --role="roles/secretmanager.secretAccessor" \
    --project="${PROJECT_ID}" >/dev/null
  RUNTIME_SA="${DEPLOYED_SA}"
fi

echo "==> [5/7] Mengambil URL HTTPS resmi dari Cloud Run"
SERVICE_URL="$(gcloud run services describe "${SERVICE_NAME}" \
  --region "${REGION}" \
  --project "${PROJECT_ID}" \
  --format='value(status.url)')"

if [[ -z "${SERVICE_URL}" || "${SERVICE_URL}" != https://* ]]; then
  echo "ERROR: Gagal mengambil URL HTTPS resmi dari Cloud Run."
  exit 1
fi
SERVICE_URL="${SERVICE_URL%/}"
echo "    URL HTTPS Resmi: ${SERVICE_URL}"

echo "==> [6/7] Mengonfigurasi APP_URL dan ALLOWED_ORIGINS dengan URL resmi + origin Android"
gcloud run services update "${SERVICE_NAME}" \
  --region "${REGION}" \
  --project "${PROJECT_ID}" \
  --update-env-vars "^@^APP_URL=${SERVICE_URL}@ALLOWED_ORIGINS=${SERVICE_URL},https://localhost,capacitor://localhost"

echo "==> [7/7] Menjalankan verifikasi endpoint produksi"
echo "--- /api/health ---"
curl -sS -i "${SERVICE_URL}/api/health" | head -n 15

echo ""
echo "--- CORS Preflight /api/advisor/chat (Origin: https://localhost) ---"
curl -sS -i -X OPTIONS \
  -H "Origin: https://localhost" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Authorization, Content-Type" \
  "${SERVICE_URL}/api/advisor/chat" | head -n 15

echo ""
echo "--- CORS Preflight /api/advisor/analyze (Origin: capacitor://localhost) ---"
curl -sS -i -X OPTIONS \
  -H "Origin: capacitor://localhost" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Authorization, Content-Type" \
  "${SERVICE_URL}/api/advisor/analyze" | head -n 15

echo ""
echo "--- Auth check tanpa token /api/advisor/chat (wajib HTTP 401) ---"
curl -sS -i -X POST -H "Content-Type: application/json" -d '{}' "${SERVICE_URL}/api/advisor/chat" | head -n 12

echo ""
echo "--- Auth check tanpa token /api/advisor/analyze (wajib HTTP 401) ---"
curl -sS -i -X POST -H "Content-Type: application/json" -d '{}' "${SERVICE_URL}/api/advisor/analyze" | head -n 12

echo ""
echo "--- Public legal pages (wajib HTTP 200) ---"
for p in /privacy /terms /account-deletion; do
  code="$(curl -sS -o /dev/null -w '%{http_code}' "${SERVICE_URL}${p}")"
  echo "GET ${p} -> HTTP ${code}"
done

echo ""
echo "=================================================================="
echo "DEPLOYMENT & VERIFIKASI SELESAI"
echo "Project ID        : ${PROJECT_ID}"
echo "Service Name      : ${SERVICE_NAME}"
echo "Region            : ${REGION}"
echo "Runtime SA        : ${RUNTIME_SA}"
echo "Official URL      : ${SERVICE_URL}"
echo "VITE_API_BASE_URL : ${SERVICE_URL}"
echo "ALLOWED_ORIGINS   : ${SERVICE_URL},https://localhost,capacitor://localhost"
echo "=================================================================="
echo "Langkah terakhir di Firebase Console (${PROJECT_ID}):"
echo "Tambahkan host '${SERVICE_URL#https://}' ke Authentication -> Settings -> Authorized domains."
