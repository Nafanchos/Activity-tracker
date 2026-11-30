-- AlterTable
ALTER TABLE "TaskRow" ADD COLUMN     "assignedBy" TEXT,
ADD COLUMN     "quantityLabel" TEXT,
ALTER COLUMN "status" DROP NOT NULL,
ALTER COLUMN "status" DROP DEFAULT;
