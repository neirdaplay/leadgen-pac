CREATE TABLE "buyers" (
	"id" serial PRIMARY KEY,
	"nom" text NOT NULL,
	"webhook_url" text,
	"secret" text,
	"codes_postaux" text[] DEFAULT '{}'::text[] NOT NULL,
	"niches" text[] DEFAULT '{}'::text[] NOT NULL,
	"prix" numeric(10,2),
	"actif" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "consents" (
	"id" serial PRIMARY KEY,
	"lead_id" uuid NOT NULL,
	"texte" text NOT NULL,
	"version" text NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"page_url" text NOT NULL,
	"landing_version" text NOT NULL,
	"ip_hash" text NOT NULL,
	"user_agent" text,
	"steps" jsonb NOT NULL,
	"retire_le" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "costs" (
	"date" date,
	"campaign_id" text,
	"adgroup_id" text,
	"cout" numeric(12,2) NOT NULL,
	"clics" integer DEFAULT 0 NOT NULL,
	"impressions" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "costs_pkey" PRIMARY KEY("date","campaign_id","adgroup_id")
);
--> statement-breakpoint
CREATE TABLE "deliveries" (
	"id" serial PRIMARY KEY,
	"lead_id" uuid NOT NULL,
	"buyer_id" integer NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"statut" text NOT NULL,
	"http_status" integer,
	"reponse" text
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" bigserial PRIMARY KEY,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"session_id" text NOT NULL,
	"type" text NOT NULL,
	"landing_slug" text,
	"variant" text,
	"step" smallint,
	"value" text,
	"meta" jsonb
);
--> statement-breakpoint
CREATE TABLE "landings_versions" (
	"id" serial PRIMARY KEY,
	"slug" text NOT NULL,
	"version" text NOT NULL,
	"content_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lead_events" (
	"id" bigserial PRIMARY KEY,
	"lead_id" uuid NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"type" text NOT NULL,
	"detail" jsonb
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"derniere_demande_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dernier_contact_at" timestamp with time zone DEFAULT now() NOT NULL,
	"nb_demandes" integer DEFAULT 1 NOT NULL,
	"niche" text NOT NULL,
	"form_flow" text NOT NULL,
	"landing_slug" text NOT NULL,
	"variant" text,
	"answers" jsonb NOT NULL,
	"score" char(1) NOT NULL,
	"hors_zone" boolean DEFAULT false NOT NULL,
	"prenom" text,
	"nom" text,
	"telephone" text,
	"telephone_verifie" boolean DEFAULT false NOT NULL,
	"email" text,
	"code_postal" text,
	"commune" text,
	"creneau" text,
	"statut" text DEFAULT 'nouveau' NOT NULL,
	"notes" text,
	"montant_signe" numeric(10,2),
	"acheteur_id" integer,
	"prix_revente" numeric(10,2),
	"gclid" text,
	"gbraid" text,
	"wbraid" text,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"utm_content" text,
	"utm_term" text,
	"mt" text,
	"loc" text,
	"dev" text,
	"referrer" text,
	"session_id" text,
	"retrait_token_hash" text,
	"anonymise_le" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "rate_hits" (
	"id" bigserial PRIMARY KEY,
	"ip_hash" text NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"landing_slug" text,
	"variant" text,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"utm_content" text,
	"utm_term" text,
	"mt" text,
	"gclid_present" boolean DEFAULT false NOT NULL,
	"device" text,
	"loc" text,
	"referrer" text,
	"visitor_hash_day" text
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "consents_lead" ON "consents" ("lead_id");--> statement-breakpoint
CREATE INDEX "consents_ip_ts" ON "consents" ("ip_hash","ts");--> statement-breakpoint
CREATE INDEX "events_ts" ON "events" ("ts");--> statement-breakpoint
CREATE INDEX "events_landing_ts" ON "events" ("landing_slug","ts");--> statement-breakpoint
CREATE INDEX "events_type_ts" ON "events" ("type","ts");--> statement-breakpoint
CREATE UNIQUE INDEX "landings_versions_slug_version" ON "landings_versions" ("slug","version");--> statement-breakpoint
CREATE INDEX "lead_events_lead" ON "lead_events" ("lead_id","ts");--> statement-breakpoint
CREATE INDEX "leads_created_at" ON "leads" ("created_at");--> statement-breakpoint
CREATE INDEX "leads_telephone" ON "leads" ("telephone","derniere_demande_at");--> statement-breakpoint
CREATE INDEX "leads_statut" ON "leads" ("statut");--> statement-breakpoint
CREATE INDEX "leads_landing" ON "leads" ("landing_slug","created_at");--> statement-breakpoint
CREATE INDEX "rate_hits_ip_ts" ON "rate_hits" ("ip_hash","ts");--> statement-breakpoint
CREATE INDEX "sessions_started_at" ON "sessions" ("started_at");--> statement-breakpoint
CREATE INDEX "sessions_landing" ON "sessions" ("landing_slug","started_at");--> statement-breakpoint
ALTER TABLE "consents" ADD CONSTRAINT "consents_lead_id_leads_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_lead_id_leads_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_buyer_id_buyers_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "buyers"("id");--> statement-breakpoint
ALTER TABLE "lead_events" ADD CONSTRAINT "lead_events_lead_id_leads_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_acheteur_id_buyers_id_fkey" FOREIGN KEY ("acheteur_id") REFERENCES "buyers"("id");