CREATE TABLE "Settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "accountBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "Settings_pkey" PRIMARY KEY ("id")
);

INSERT INTO "Settings" ("id", "accountBalance") VALUES ('default', 0) ON CONFLICT DO NOTHING;
