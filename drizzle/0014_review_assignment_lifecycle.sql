-- Preserve existing assignment states and add explicit terminal lifecycle states.
-- This migration is additive and has not been applied to any database.
ALTER TABLE `review_assignments`
MODIFY COLUMN `status` ENUM('assigned', 'accepted', 'declined', 'completed', 'revoked', 'expired') NOT NULL DEFAULT 'assigned';
