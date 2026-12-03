-- "Mark as known?" hint (D-152): the streak at which the hint shows again after "Not yet".
ALTER TABLE "cards" ADD COLUMN "known_hint_after" SMALLINT;
