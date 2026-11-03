/*
  Warnings:

  - You are about to drop the column `docTypeId` on the `TaskRow` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "TaskRow" DROP COLUMN "docTypeId",
ADD COLUMN     "docType" TEXT;
