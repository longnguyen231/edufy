-- Drop unique key on (tutor_id, is_current) to allow multiple historical subscriptions per tutor
ALTER TABLE tutor_subscriptions
    DROP INDEX uq_tutor_one_current;
