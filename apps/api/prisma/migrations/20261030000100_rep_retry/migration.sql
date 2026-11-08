ALTER TABLE "Rep" ADD COLUMN "retryOfId" TEXT;
CREATE UNIQUE INDEX "Rep_retryOfId_key" ON "Rep"("retryOfId");
