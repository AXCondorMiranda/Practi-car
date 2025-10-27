/*
  Warnings:

  - A unique constraint covering the columns `[code]` on the table `License` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `code` to the `License` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."License" ADD COLUMN     "code" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."User" ADD COLUMN     "isAdmin" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE UNIQUE INDEX "License_code_key" ON "public"."License"("code");
