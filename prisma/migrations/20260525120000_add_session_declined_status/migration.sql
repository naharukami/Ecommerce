-- AlterEnum: add declined status for tutor-rejected session requests
ALTER TABLE `tutoring_sessions` MODIFY `status` ENUM('pending', 'approved', 'completed', 'cancelled', 'declined', 'suspended') NOT NULL DEFAULT 'pending';
