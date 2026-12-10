CREATE TYPE "public"."agreement_document" AS ENUM('community_agreement', 'privacy_notice');--> statement-breakpoint
CREATE TABLE "user_agreement_acceptances" (
	"user_id" uuid NOT NULL,
	"document" "agreement_document" NOT NULL,
	"version" text NOT NULL,
	"accepted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_agreement_acceptances_pk" PRIMARY KEY("user_id","document","version")
);
--> statement-breakpoint
ALTER TABLE "user_agreement_acceptances" ADD CONSTRAINT "user_agreement_acceptances_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;