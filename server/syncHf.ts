import { DATA_DIR, HF_BUCKET_ID } from './config';
import { hfStorage } from './hfStorage';

async function main() {
  const args = new Set(process.argv.slice(2));
  if (!hfStorage.isConfigured()) {
    console.error(
      `[HF Bucket] Hugging Face Bucket (${HF_BUCKET_ID}) S3 credentials are not configured. Set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.`
    );
    process.exit(1);
  }

  if (args.has('--upload')) {
    console.log(`[HF Bucket] Uploading knowledge base from ${DATA_DIR} to ${HF_BUCKET_ID}...`);
    const res = await hfStorage.uploadKbToHf(DATA_DIR);
    console.log('[HF Bucket] Done:', res);
    return;
  }

  if (args.has('--sync')) {
    console.log(`[HF Bucket] Syncing knowledge base from ${HF_BUCKET_ID} into ${DATA_DIR}...`);
    const res = await hfStorage.syncKbFromHf(DATA_DIR);
    console.log('[HF Bucket] Done:', res);
    return;
  }

  const bucket = await hfStorage.getBucketName();
  console.log({ configured: hfStorage.isConfigured(), bucketId: HF_BUCKET_ID, bucket });
}

main().catch((err) => {
  console.error('[HF Bucket] Fatal error:', err);
  process.exit(1);
});
