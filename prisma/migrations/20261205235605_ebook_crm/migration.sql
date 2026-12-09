BEGIN;
-- CreateTable
CREATE TABLE "crm_contacts" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(254),
    "phone" VARCHAR(25),
    "profile_id" INTEGER,
    "profile_slug" VARCHAR(150),
    "source" VARCHAR(30) NOT NULL,
    "stage" VARCHAR(40) NOT NULL DEFAULT 'Novo interesse',
    "interest" VARCHAR(80),
    "experience" VARCHAR(80),
    "area" VARCHAR(80),
    "invitation_consent" BOOLEAN NOT NULL DEFAULT false,
    "consent_at" TIMESTAMP(3),
    "privacy_version" VARCHAR(30),
    "download_token_hash" VARCHAR(64),
    "download_token_expires_at" TIMESTAMP(3),
    "download_clicked_at" TIMESTAMP(3),
    "notes" VARCHAR(5000) NOT NULL DEFAULT '',
    "owner" VARCHAR(100) NOT NULL DEFAULT '',
    "next_action" VARCHAR(250) NOT NULL DEFAULT '',
    "next_action_at" TIMESTAMP(3),
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "crm_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ebook_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "title" VARCHAR(120) NOT NULL DEFAULT 'Primeiros passos na capelania',
    "description" VARCHAR(500) NOT NULL DEFAULT 'Um convite para conhecer a capelania e refletir sobre o cuidado com o próximo.',
    "download_url" VARCHAR(1000) NOT NULL DEFAULT '',
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "invite_subject" VARCHAR(150) NOT NULL DEFAULT 'Vamos continuar essa caminhada na capelania?',
    "invite_body" VARCHAR(4000) NOT NULL DEFAULT '',
    "updated_by" INTEGER,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ebook_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crm_rate_limits" (
    "key" VARCHAR(64) NOT NULL,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attempts" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "crm_rate_limits_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "crm_contacts_email_key" ON "crm_contacts"("email");

-- CreateIndex
CREATE UNIQUE INDEX "crm_contacts_profile_id_key" ON "crm_contacts"("profile_id");

-- CreateIndex
CREATE UNIQUE INDEX "crm_contacts_download_token_hash_key" ON "crm_contacts"("download_token_hash");

-- CreateIndex
CREATE INDEX "crm_contacts_stage_id_idx" ON "crm_contacts"("stage", "id");

-- CreateIndex
CREATE INDEX "crm_contacts_source_id_idx" ON "crm_contacts"("source", "id");

-- CreateIndex
CREATE INDEX "crm_contacts_next_action_at_id_idx" ON "crm_contacts"("next_action_at", "id");

-- CreateIndex
CREATE INDEX "crm_rate_limits_started_at_idx" ON "crm_rate_limits"("started_at");

COMMIT;
